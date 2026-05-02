import { useEffect, useRef } from "react";
import Constants from "expo-constants";
import { useSessionStore } from "@/state/sessionStore";
import type { Suggestion } from "@/suggestions/types";

const WORKER_URL =
  (Constants.expoConfig?.extra as { workerBaseUrl?: string } | undefined)
    ?.workerBaseUrl ?? "http://localhost:8787";

// Subscribe to the Worker's SSE stream of suggestions for the active session.
// React Native's fetch supports streaming via ReadableStream on iOS 17+.
export function useSuggestions() {
  const sessionId = useSessionStore((s) => s.sessionId);
  const sttMode = useSessionStore((s) => s.sttMode);
  const isRecording = useSessionStore((s) => s.isRecording);
  const pushSuggestion = useSessionStore((s) => s.pushSuggestion);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isRecording || !sessionId || sttMode === "local") return;

    const controller = new AbortController();
    abortRef.current = controller;

    void streamSuggestions({
      url: `${WORKER_URL}/v1/session/stream?sessionId=${encodeURIComponent(sessionId)}`,
      signal: controller.signal,
      onSuggestion: pushSuggestion,
    }).catch((err) => {
      if (controller.signal.aborted) return;
      console.warn("suggestions stream failed", err);
    });

    return () => controller.abort();
  }, [isRecording, sessionId, sttMode, pushSuggestion]);
}

interface StreamArgs {
  url: string;
  signal: AbortSignal;
  onSuggestion: (s: Suggestion) => void;
}

async function streamSuggestions({ url, signal, onSuggestion }: StreamArgs) {
  const res = await fetch(url, {
    method: "GET",
    headers: { accept: "text/event-stream" },
    signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`stream failed: ${res.status}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (!signal.aborted) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // Split by SSE event delimiter (blank line).
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      handleEvent(raw, onSuggestion);
    }
  }
}

function handleEvent(raw: string, onSuggestion: (s: Suggestion) => void) {
  let event = "message";
  let data = "";
  for (const line of raw.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data += line.slice(5).trim();
  }
  if (!data) return;

  if (event === "suggestion") {
    try {
      onSuggestion(JSON.parse(data) as Suggestion);
    } catch {
      /* drop malformed */
    }
  }
}
