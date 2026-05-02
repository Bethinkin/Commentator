import * as FileSystem from "expo-file-system/legacy";
import type { TranscriptSegment } from "@/suggestions/types";

const TRANSCRIPT_DIR = `${FileSystem.documentDirectory}transcripts/`;

export interface SavedTranscript {
  sessionId: string;
  startedAt: number;
  endedAt: number;
  segments: TranscriptSegment[];
}

export async function saveTranscript(t: SavedTranscript): Promise<string> {
  await FileSystem.makeDirectoryAsync(TRANSCRIPT_DIR, { intermediates: true });
  const path = `${TRANSCRIPT_DIR}${t.sessionId}.json`;
  await FileSystem.writeAsStringAsync(path, JSON.stringify(t, null, 2), {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return path;
}

export async function clearAllTranscripts(): Promise<void> {
  const info = await FileSystem.getInfoAsync(TRANSCRIPT_DIR);
  if (info.exists) {
    await FileSystem.deleteAsync(TRANSCRIPT_DIR, { idempotent: true });
  }
}
