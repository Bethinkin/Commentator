import type { TranscriptSegment } from "@/suggestions/types";

export interface DeepgramEvents {
  onPartial: (text: string) => void;
  onFinal: (segment: TranscriptSegment) => void;
  onError: (err: Error) => void;
  onClose: () => void;
}

export interface DeepgramOptions {
  token: string;
  sampleRate?: number; // default 16000
}

const DEEPGRAM_URL = "wss://api.deepgram.com/v1/listen";

// Speaks linear16 / 16kHz / mono — must match the PCM the recorder emits.
function buildUrl(sampleRate: number): string {
  const params = new URLSearchParams({
    model: "nova-3",
    encoding: "linear16",
    sample_rate: String(sampleRate),
    channels: "1",
    interim_results: "true",
    punctuate: "true",
    smart_format: "true",
    diarize: "true",
    endpointing: "300",
  });
  return `${DEEPGRAM_URL}?${params.toString()}`;
}

export class DeepgramClient {
  private ws: WebSocket | null = null;
  private events: DeepgramEvents;
  private opts: DeepgramOptions;
  private startedAt = 0;

  constructor(opts: DeepgramOptions, events: DeepgramEvents) {
    this.opts = opts;
    this.events = events;
  }

  async connect(): Promise<void> {
    const url = buildUrl(this.opts.sampleRate ?? 16000);
    // Deepgram supports token auth via Sec-WebSocket-Protocol; React Native
    // WebSocket accepts the protocols arg as the second parameter.
    this.ws = new WebSocket(url, ["token", this.opts.token]);
    this.startedAt = Date.now();

    return new Promise((resolve, reject) => {
      if (!this.ws) return reject(new Error("ws missing"));
      this.ws.onopen = () => resolve();
      this.ws.onerror = (event) => {
        const err = new Error("deepgram websocket error");
        this.events.onError(err);
        reject(err);
      };
      this.ws.onmessage = (event) => this.handleMessage(event);
      this.ws.onclose = () => this.events.onClose();
    });
  }

  // Send a base64-encoded little-endian 16-bit PCM frame.
  sendFrame(base64Pcm: string) {
    if (!this.ws || this.ws.readyState !== 1) return;
    const bytes = base64ToBytes(base64Pcm);
    this.ws.send(bytes.buffer);
  }

  close() {
    if (!this.ws) return;
    try {
      // Deepgram interprets a final empty payload as "close after final".
      this.ws.send(JSON.stringify({ type: "CloseStream" }));
    } catch {
      /* noop */
    }
    this.ws.close();
    this.ws = null;
  }

  private handleMessage(event: MessageEvent) {
    let payload: DeepgramFrame;
    try {
      payload = JSON.parse(event.data as string) as DeepgramFrame;
    } catch {
      return;
    }
    if (payload.type !== "Results") return;
    const alt = payload.channel?.alternatives?.[0];
    if (!alt) return;

    if (!payload.is_final) {
      this.events.onPartial(alt.transcript ?? "");
      return;
    }

    if (!alt.transcript || alt.transcript.trim().length === 0) return;

    const startMs = this.startedAt + Math.round((payload.start ?? 0) * 1000);
    const endMs =
      this.startedAt +
      Math.round(((payload.start ?? 0) + (payload.duration ?? 0)) * 1000);

    const speaker =
      alt.words && alt.words.length > 0 && alt.words[0].speaker !== undefined
        ? alt.words[0].speaker
        : null;

    const segment: TranscriptSegment = {
      id: `${startMs}-${endMs}`,
      speaker,
      text: alt.transcript.trim(),
      startMs,
      endMs,
    };
    this.events.onFinal(segment);
  }
}

interface DeepgramFrame {
  type: string;
  is_final?: boolean;
  start?: number;
  duration?: number;
  channel?: {
    alternatives?: Array<{
      transcript?: string;
      words?: Array<{ speaker?: number; word: string; start: number; end: number }>;
    }>;
  };
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = globalThis.atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
