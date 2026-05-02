import { requireNativeModule } from "expo-modules-core";

interface PcmAudioNative {
  start(sampleRate: number, bufferMs: number): Promise<void>;
  stop(): Promise<void>;
  requestPermissions(): Promise<boolean>;
  getPermissionStatus(): Promise<"granted" | "denied" | "undetermined">;
}

export default requireNativeModule<PcmAudioNative>("PcmAudio");
