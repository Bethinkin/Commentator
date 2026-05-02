import type { TranscriptSegment } from "@/suggestions/types";

export interface DeepgramHandlers {
  onPartial: (text: string) => void;
  onFinal: (segment: TranscriptSegment) => void;
  onError: (err: Error) => void;
  onClose: () => void;
}

export interface DeepgramOptions {
  token: string;
  sampleRate?: number;
}

const DEEPGRAM_URL = "wss://api.deepgram.com/v1/listen";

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

export class DeepgramClient {
  private ws: WebSocket | null = null;
  private handlers: DeepgramHandlers;
  private opts: DeepgramOptions;
  private startedAt = 0;

  constructor(opts: DeepgramOptions, handlers: DeepgramHandlers) {
    this.opts = opts;
    this.handlers = handlers;
  }

  connect(): Promise<void> {
    const url = buildUrl(this.opts.sampleRate ?? 16000);
    // Browsers don't allow custom headers on WebSocket; Deepgram supports
    // the protocols-array trick: ["token", "<api-key>"].
    this.ws = new WebSocket(url, ["token", this.opts.token]);
    this.ws.binaryType = "arraybuffer";
    this.startedAt = Date.now();

    return new Promise((resolve, reject) => {
      if (!this.ws) return reject(new Error("ws missing"));
      this.ws.onopen = () => resolve();
      this.ws.onerror = () => {
        const err = new Error("deepgram websocket error");
        this.handlers.onError(err);
        reject(err);
      };
      this.ws.onmessage = (event) => this.handleMessage(event);
      this.ws.onclose = () => this.handlers.onClose();
    });
  }

  sendFrame(pcm: ArrayBuffer): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(pcm);
  }

  close(): void {
    if (!this.ws) return;
    try {
      this.ws.send(JSON.stringify({ type: "CloseStream" }));
    } catch {
      /* noop */
    }
    this.ws.close();
    this.ws = null;
  }

  private handleMessage(event: MessageEvent): void {
    if (typeof event.data !== "string") return;
    let payload: DeepgramFrame;
    try {
      payload = JSON.parse(event.data) as DeepgramFrame;
    } catch {
      return;
    }
    if (payload.type !== "Results") return;
    const alt = payload.channel?.alternatives?.[0];
    if (!alt) return;

    if (!payload.is_final) {
      this.handlers.onPartial(alt.transcript ?? "");
      return;
    }
    if (!alt.transcript || alt.transcript.trim().length === 0) return;

    const startMs = this.startedAt + Math.round((payload.start ?? 0) * 1000);
    const endMs =
      this.startedAt +
      Math.round(((payload.start ?? 0) + (payload.duration ?? 0)) * 1000);
    const speaker =
      alt.words && alt.words.length > 0 && alt.words[0].speaker !== undefined
        ? alt.words[0].speaker ?? null
        : null;

    this.handlers.onFinal({
      id: `${startMs}-${endMs}`,
      speaker,
      text: alt.transcript.trim(),
      startMs,
      endMs,
    });
  }
}
