import type Anthropic from "@anthropic-ai/sdk";
import type { TranscriptSegment, Suggestion } from "./types";

const SYSTEM_PROMPT = `You are Commentator, a real-time conversation co-pilot whispering in the user's ear.

You receive a rolling transcript of a live conversation. The user is one of the speakers; the other parties are unnamed. Your job is to surface 1-3 short, glanceable prompts the user could say in the next 10 seconds to keep the conversation going meaningfully.

Each suggestion is one of:
  - "question": something the user could ask the other party to learn more or steer the conversation
  - "comment": something the user could say to add a relevant insight or contribute
  - "fact": a quickly-verifiable fact that's relevant to what was just said and would land naturally in conversation

HARD CONSTRAINTS:
  - Each suggestion is at most ~15 words. Phrase it as the user would actually say it.
  - Do NOT repeat suggestions you (or earlier turns) already provided — recent suggestions are listed at the end.
  - Do NOT suggest things the user already said.
  - If nothing genuinely useful comes to mind, return an empty suggestions array.
  - Prefer specificity over generic prompts. "What got you started in robotics?" beats "Tell me more."
  - Skew toward genuine curiosity and warmth. Avoid anything that would sound canned, sycophantic, or interview-like.

OUTPUT FORMAT: Return ONLY valid JSON matching this shape, with no preamble or explanation:
{
  "suggestions": [
    { "type": "question" | "comment" | "fact", "text": "...", "confidence": 0.0-1.0 }
  ]
}`;

const FEW_SHOT_EXAMPLE = `EXAMPLE INPUT TRANSCRIPT (truncated):
[Speaker 1] So I've been spending most of my time on the new compiler. It's been a lot.
[Speaker 0] Oh nice, what made you pick the compiler over the runtime team?
[Speaker 1] Honestly the people. The runtime folks were great but the compiler crew were doing the work I wanted to learn from.

EXAMPLE OUTPUT:
{"suggestions":[
  {"type":"question","text":"Who on the compiler team has shaped how you think about the work?","confidence":0.78},
  {"type":"comment","text":"That's a really underrated reason — most people pick teams for the tech.","confidence":0.62}
]}`;

export interface BuildPromptInput {
  segments: TranscriptSegment[];
  recentSuggestions: Suggestion[];
  // The user's identifier in diarization, if known. Defaults to speaker 0.
  userSpeaker: number;
}

export function buildMessages(input: BuildPromptInput): {
  system: Anthropic.TextBlockParam[];
  messages: Anthropic.MessageParam[];
} {
  // The system prompt + few-shot are stable across the whole session — cache.
  const system: Anthropic.TextBlockParam[] = [
    { type: "text", text: SYSTEM_PROMPT },
    {
      type: "text",
      text: FEW_SHOT_EXAMPLE,
      cache_control: { type: "ephemeral" },
    },
  ];

  // Split segments into a "stable prefix" (older, frozen) and "fresh tail"
  // (recent ~30s). Cache the prefix; the tail changes every call.
  const TAIL_MS = 30_000;
  const now = Date.now();
  const prefix: TranscriptSegment[] = [];
  const tail: TranscriptSegment[] = [];
  for (const seg of input.segments) {
    if (now - seg.endMs > TAIL_MS) prefix.push(seg);
    else tail.push(seg);
  }

  const prefixText =
    prefix.length === 0
      ? "(no earlier transcript)"
      : prefix.map((s) => formatSegment(s, input.userSpeaker)).join("\n");

  const tailText =
    tail.length === 0
      ? "(no recent speech)"
      : tail.map((s) => formatSegment(s, input.userSpeaker)).join("\n");

  const recentSuggestionsText =
    input.recentSuggestions.length === 0
      ? "(none yet)"
      : input.recentSuggestions
          .slice(0, 6)
          .map((s) => `- [${s.type}] ${s.text}`)
          .join("\n");

  const messages: Anthropic.MessageParam[] = [
    {
      role: "user",
      content: [
        {
          type: "text",
          text: `EARLIER TRANSCRIPT (cached):\n${prefixText}`,
          cache_control: { type: "ephemeral" },
        },
        {
          type: "text",
          text: `RECENT TRANSCRIPT (last ~30s):\n${tailText}\n\nRECENT SUGGESTIONS YOU'VE ALREADY PROVIDED:\n${recentSuggestionsText}\n\nReturn the JSON object now.`,
        },
      ],
    },
  ];

  return { system, messages };
}

function formatSegment(seg: TranscriptSegment, userSpeaker: number): string {
  const speaker =
    seg.speaker === null
      ? "?"
      : seg.speaker === userSpeaker
      ? "USER"
      : `Speaker ${seg.speaker}`;
  return `[${speaker}] ${seg.text}`;
}
