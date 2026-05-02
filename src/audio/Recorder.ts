import * as PcmAudio from "../../modules/expo-pcm-audio/src";
import type { PcmFrameEvent } from "../../modules/expo-pcm-audio/src";

export type FrameListener = (event: PcmFrameEvent) => void;

export class Recorder {
  private subscription: { remove: () => void } | null = null;
  private running = false;

  async start(listener: FrameListener) {
    if (this.running) return;
    await PcmAudio.start({ sampleRate: 16000, bufferMs: 100 });
    this.subscription = PcmAudio.onFrame(listener);
    this.running = true;
  }

  async stop() {
    if (!this.running) return;
    this.subscription?.remove();
    this.subscription = null;
    await PcmAudio.stop();
    this.running = false;
  }

  get isRunning() {
    return this.running;
  }
}

export const recorder = new Recorder();
