import { useEffect } from "react";
import { useSessionStore } from "@/state/store";
import { WORKER_URL, getPassword } from "@/lib/env";
import type { Suggestion } from "./types";

// Subscribe to the Worker's SSE stream of suggestions for the active session.
// The native EventSource API doesn't support custom headers, so we encode the
// shared password as a query param (still over TLS — safe for a personal tool).
export function useSuggestions() {
  const sessionId = useSessionStore((s) => s.sessionId);
  const isRecording = useSessionStore((s) => s.isRecording);
  const pushSuggestion = useSessionStore((s) => s.pushSuggestion);

  useEffect(() => {
    if (!isRecording || !sessionId) return;

    const url = new URL("/v1/session/stream", WORKER_URL);
    url.searchParams.set("sessionId", sessionId);
    const pw = getPassword();
    if (pw) url.searchParams.set("auth", pw);

    const source = new EventSource(url.toString());

    source.addEventListener("suggestion", (event) => {
      try {
        pushSuggestion(JSON.parse((event as MessageEvent).data) as Suggestion);
      } catch {
        /* drop malformed */
      }
    });

    source.onerror = () => {
      // EventSource auto-reconnects; nothing to do.
    };

    return () => source.close();
  }, [isRecording, sessionId, pushSuggestion]);
}
