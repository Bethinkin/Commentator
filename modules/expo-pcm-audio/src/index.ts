import { EventEmitter, Subscription } from "expo-modules-core";
import PcmAudioModule from "./PcmAudioModule";

export interface PcmFrameEvent {
  // Base64-encoded little-endian 16-bit PCM, mono, 16 kHz.
  pcm: string;
  // Number of audio samples (frames) in this chunk.
  frames: number;
  // RMS level in [0, 1], handy for visualizers and silence detection.
  rms: number;
  // CFAbsoluteTime when this buffer was captured, in seconds.
  capturedAt: number;
}

export interface PcmStartOptions {
  sampleRate?: number; // default 16000
  // Approximate buffer duration in milliseconds. Frame events fire at this cadence.
  bufferMs?: number; // default 100
}

const emitter = new EventEmitter(PcmAudioModule);

export async function start(opts: PcmStartOptions = {}): Promise<void> {
  await PcmAudioModule.start(opts.sampleRate ?? 16000, opts.bufferMs ?? 100);
}

export async function stop(): Promise<void> {
  await PcmAudioModule.stop();
}

export function onFrame(listener: (event: PcmFrameEvent) => void): Subscription {
  return emitter.addListener<PcmFrameEvent>("onFrame", listener);
}

export async function requestPermissions(): Promise<boolean> {
  return PcmAudioModule.requestPermissions();
}

export async function getPermissionStatus(): Promise<
  "granted" | "denied" | "undetermined"
> {
  return PcmAudioModule.getPermissionStatus();
}
