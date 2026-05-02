import { WORKER_URL, authHeaders } from "@/lib/env";
import type { TranscriptSegment } from "./types";

function workerUrl(path: string, sessionId?: string): string {
  const url = new URL(path, WORKER_URL);
  if (sessionId) url.searchParams.set("sessionId", sessionId);
  return url.toString();
}

export async function fetchSttToken(): Promise<string> {
  const res = await fetch(workerUrl("/v1/stt-token"), {
    method: "POST",
    headers: { ...authHeaders() },
  });
  if (res.status === 401) throw new AuthError();
  if (!res.ok) throw new Error(`stt-token failed: ${res.status}`);
  const body = (await res.json()) as { token: string };
  return body.token;
}

export async function postSegment(
  sessionId: string,
  segment: TranscriptSegment
): Promise<void> {
  await fetch(workerUrl("/v1/session/input", sessionId), {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders() },
    body: JSON.stringify({ type: "segment", segment }),
  }).catch((err) => console.warn("postSegment failed", err));
}

export async function postStop(sessionId: string): Promise<void> {
  await fetch(workerUrl("/v1/session/input", sessionId), {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders() },
    body: JSON.stringify({ type: "stop" }),
  }).catch(() => {});
}

export async function postFeedback(
  sessionId: string,
  suggestionId: string,
  action: "used" | "dismissed"
): Promise<void> {
  await fetch(workerUrl("/v1/session/feedback", sessionId), {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders() },
    body: JSON.stringify({ suggestionId, action }),
  }).catch(() => {});
}

export class AuthError extends Error {
  constructor() {
    super("auth failed");
    this.name = "AuthError";
  }
}
