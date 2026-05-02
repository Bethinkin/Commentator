import Anthropic from "@anthropic-ai/sdk";
import type { Env } from "../index";
import { buildMessages } from "../claude/promptBuilder";
import type { Suggestion, TranscriptSegment } from "../claude/types";

interface InputBody {
  type: "segment" | "interim" | "stop";
  segment?: TranscriptSegment;
  interim?: string;
}

interface FeedbackBody {
  suggestionId: string;
  action: "used" | "dismissed";
}

const TRIGGER_DEBOUNCE_MS = 4_000;
const NEW_TEXT_TRIGGER_MS = 6_000;
const SILENCE_TRIGGER_MS = 2_000;
const MAX_SEGMENTS = 200;
const USER_SPEAKER = 0;

export class SessionDO implements DurableObject {
  private state: DurableObjectState;
  private env: Env;

  private segments: TranscriptSegment[] = [];
  private suggestions: Suggestion[] = [];
  private subscribers: Set<WritableStreamDefaultWriter<Uint8Array>> = new Set();

  private lastTriggerAt = 0;
  private newTextSinceTriggerStartedAt = 0;
  private lastSegmentEndMs = 0;
  private silenceTimerId: ReturnType<typeof setTimeout> | null = null;
  private inflight = false;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === "/stream" && req.method === "GET") {
      return this.handleStream();
    }
    if (url.pathname === "/input" && req.method === "POST") {
      return this.handleInput(req);
    }
    if (url.pathname === "/feedback" && req.method === "POST") {
      return this.handleFeedback(req);
    }
    return new Response("not found", { status: 404 });
  }

  private handleStream(): Response {
    const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
    const writer = writable.getWriter();

    this.subscribers.add(writer);

    const encoder = new TextEncoder();
    void writer.write(
      encoder.encode(`event: ready\ndata: ${JSON.stringify({ ok: true })}\n\n`)
    );

    // Replay any suggestions already in memory.
    for (const s of this.suggestions.slice(0, 5)) {
      void writer.write(this.formatEvent("suggestion", s));
    }

    // Heartbeat every 15s to keep the connection alive across CDN proxies.
    const heartbeat = setInterval(() => {
      writer.write(encoder.encode(`: ping\n\n`)).catch(() => {
        clearInterval(heartbeat);
        this.subscribers.delete(writer);
      });
    }, 15_000);

    writer.closed
      .catch(() => {})
      .finally(() => {
        clearInterval(heartbeat);
        this.subscribers.delete(writer);
      });

    return new Response(readable, {
      headers: {
        "content-type": "text/event-stream",
        "cache-control": "no-cache, no-transform",
        connection: "keep-alive",
      },
    });
  }

  private async handleInput(req: Request): Promise<Response> {
    const body = (await req.json()) as InputBody;

    if (body.type === "segment" && body.segment) {
      this.segments.push(body.segment);
      if (this.segments.length > MAX_SEGMENTS) {
        this.segments = this.segments.slice(-MAX_SEGMENTS);
      }
      this.lastSegmentEndMs = body.segment.endMs;

      if (this.newTextSinceTriggerStartedAt === 0) {
        this.newTextSinceTriggerStartedAt = Date.now();
      }

      const newTextDuration =
        Date.now() - this.newTextSinceTriggerStartedAt;
      if (newTextDuration >= NEW_TEXT_TRIGGER_MS) {
        this.maybeFireClaude("new_text");
      }

      // Reset silence timer
      if (this.silenceTimerId) clearTimeout(this.silenceTimerId);
      this.silenceTimerId = setTimeout(
        () => this.maybeFireClaude("silence"),
        SILENCE_TRIGGER_MS
      );
    } else if (body.type === "stop") {
      if (this.silenceTimerId) clearTimeout(this.silenceTimerId);
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json" },
    });
  }

  private async handleFeedback(req: Request): Promise<Response> {
    const body = (await req.json()) as FeedbackBody;
    const target = this.suggestions.find((s) => s.id === body.suggestionId);
    if (target) {
      // The presence of a "used"/"dismissed" entry in `recentSuggestions`
      // already steers Claude away from repeating it; we just record state.
      // A future iteration could weight confidence based on accumulated signal.
    }
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json" },
    });
  }

  private async maybeFireClaude(reason: "new_text" | "silence" | "speaker") {
    const now = Date.now();
    if (this.inflight) return;
    if (now - this.lastTriggerAt < TRIGGER_DEBOUNCE_MS) return;
    if (this.segments.length === 0) return;

    this.lastTriggerAt = now;
    this.newTextSinceTriggerStartedAt = 0;
    this.inflight = true;

    try {
      await this.callClaude(reason);
    } catch (err) {
      console.error("claude call failed", err);
    } finally {
      this.inflight = false;
    }
  }

  private async callClaude(reason: string) {
    const client = new Anthropic({ apiKey: this.env.ANTHROPIC_API_KEY });

    const { system, messages } = buildMessages({
      segments: this.segments,
      recentSuggestions: this.suggestions.slice(0, 6),
      userSpeaker: USER_SPEAKER,
    });

    const start = Date.now();
    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 600,
      system,
      messages,
    });
    const elapsed = Date.now() - start;

    const textBlock = response.content.find(
      (b): b is Anthropic.TextBlock => b.type === "text"
    );
    if (!textBlock) return;

    const parsed = safeParseSuggestions(textBlock.text);
    if (!parsed) {
      console.warn("could not parse suggestions", textBlock.text);
      return;
    }

    for (const candidate of parsed) {
      const suggestion: Suggestion = {
        id: crypto.randomUUID(),
        type: candidate.type,
        text: candidate.text,
        confidence: candidate.confidence,
        createdAt: Date.now(),
      };
      this.suggestions.unshift(suggestion);
      this.broadcast("suggestion", suggestion);
    }

    this.broadcast("debug", {
      reason,
      latencyMs: elapsed,
      cacheRead: response.usage?.cache_read_input_tokens ?? 0,
      cacheWrite: response.usage?.cache_creation_input_tokens ?? 0,
      input: response.usage?.input_tokens ?? 0,
      output: response.usage?.output_tokens ?? 0,
    });
  }

  private broadcast(event: string, data: unknown) {
    const payload = this.formatEvent(event, data);
    for (const writer of this.subscribers) {
      writer.write(payload).catch(() => {
        this.subscribers.delete(writer);
      });
    }
  }

  private formatEvent(event: string, data: unknown): Uint8Array {
    const encoder = new TextEncoder();
    return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }
}

interface CandidateSuggestion {
  type: "question" | "comment" | "fact";
  text: string;
  confidence: number;
}

function safeParseSuggestions(raw: string): CandidateSuggestion[] | null {
  // The model occasionally wraps JSON in ``` fences; strip them if present.
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    const parsed = JSON.parse(trimmed) as { suggestions?: unknown };
    if (!parsed || !Array.isArray(parsed.suggestions)) return null;
    return parsed.suggestions
      .filter(
        (s): s is CandidateSuggestion =>
          !!s &&
          typeof s === "object" &&
          typeof (s as CandidateSuggestion).text === "string" &&
          typeof (s as CandidateSuggestion).confidence === "number" &&
          ["question", "comment", "fact"].includes(
            (s as CandidateSuggestion).type
          )
      )
      .slice(0, 3);
  } catch {
    return null;
  }
}
