import { Platform } from "react-native";
import type { TranscriptSegment } from "@/suggestions/types";

export interface LocalSttHandlers {
  onPartial: (text: string) => void;
  onFinal: (segment: TranscriptSegment) => void;
  onError: (err: Error) => void;
}

// Placeholder for the iOS SFSpeechRecognizer bridge. The native side ships
// in a follow-up so the JS surface can be wired now without blocking on it.
// In Local Mode the Deepgram path is bypassed entirely and Claude calls are
// disabled — see Settings → "Local-only mode".
export class LocalSTT {
  private handlers: LocalSttHandlers;
  private running = false;

  constructor(handlers: LocalSttHandlers) {
    this.handlers = handlers;
  }

  async start(): Promise<void> {
    if (Platform.OS !== "ios") {
      throw new Error("Local STT is iOS-only in this build");
    }
    if (this.running) return;
    this.running = true;
    // TODO: bridge SFSpeechRecognizer in modules/expo-pcm-audio (or a sibling
    // module). The recorder's PCM stream can be fed straight into a
    // SFSpeechAudioBufferRecognitionRequest.
  }

  async stop(): Promise<void> {
    this.running = false;
  }

  get isRunning() {
    return this.running;
  }
}
