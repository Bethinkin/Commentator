import Constants from "expo-constants";
import type { TranscriptSegment } from "@/suggestions/types";

const WORKER_URL =
  (Constants.expoConfig?.extra as { workerBaseUrl?: string } | undefined)
    ?.workerBaseUrl ?? "http://localhost:8787";

export async function postSegment(sessionId: string, segment: TranscriptSegment) {
  await fetch(
    `${WORKER_URL}/v1/session/input?sessionId=${encodeURIComponent(sessionId)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "segment", segment }),
    }
  ).catch((err) => console.warn("postSegment failed", err));
}

export async function postStop(sessionId: string) {
  await fetch(
    `${WORKER_URL}/v1/session/input?sessionId=${encodeURIComponent(sessionId)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "stop" }),
    }
  ).catch(() => {});
}

export async function postFeedback(
  sessionId: string,
  suggestionId: string,
  action: "used" | "dismissed"
) {
  await fetch(
    `${WORKER_URL}/v1/session/feedback?sessionId=${encodeURIComponent(sessionId)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ suggestionId, action }),
    }
  ).catch(() => {});
}

export async function fetchSttToken(): Promise<string> {
  const res = await fetch(`${WORKER_URL}/v1/stt-token`, { method: "POST" });
  if (!res.ok) throw new Error(`stt-token failed: ${res.status}`);
  const body = (await res.json()) as { token: string };
  return body.token;
}
