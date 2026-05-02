import * as PcmAudio from "../../modules/expo-pcm-audio/src";

export async function ensureMicPermission(): Promise<boolean> {
  const status = await PcmAudio.getPermissionStatus();
  if (status === "granted") return true;
  if (status === "denied") return false;
  return PcmAudio.requestPermissions();
}
