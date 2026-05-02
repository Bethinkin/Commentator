import { useCallback, useRef } from "react";
import { recorder } from "./recorder";
import { DeepgramClient } from "@/stt/deepgram";
import { useSessionStore } from "@/state/store";
import { fetchSttToken, postSegment, postStop, AuthError } from "@/suggestions/client";

export type StartError = "auth" | "mic" | "stt" | "unknown";

export function useListener() {
  const dgRef = useRef<DeepgramClient | null>(null);

  const start = useCallback(async (): Promise<StartError | null> => {
    let token: string;
    try {
      token = await fetchSttToken();
    } catch (err) {
      if (err instanceof AuthError) return "auth";
      console.warn("stt token failed", err);
      return "stt";
    }

    const sessionId = generateSessionId();
    useSessionStore.getState().startSession(sessionId);

    const dg = new DeepgramClient(
      { token },
      {
        onPartial: (text) => useSessionStore.getState().setInterim(text),
        onFinal: (segment) => {
          useSessionStore.getState().appendFinalSegment(segment);
          void postSegment(sessionId, segment);
        },
        onError: (err) => console.warn("deepgram", err),
        onClose: () => {},
      }
    );

    try {
      await dg.connect();
    } catch (err) {
      console.warn("deepgram connect failed", err);
      useSessionStore.getState().stopSession();
      return "stt";
    }
    dgRef.current = dg;

    try {
      await recorder.start((frame) => dg.sendFrame(frame.pcm));
    } catch (err) {
      console.warn("mic failed", err);
      dg.close();
      dgRef.current = null;
      useSessionStore.getState().stopSession();
      return "mic";
    }

    return null;
  }, []);

  const stop = useCallback(async () => {
    const sessionId = useSessionStore.getState().sessionId;
    await recorder.stop();
    dgRef.current?.close();
    dgRef.current = null;
    if (sessionId) void postStop(sessionId);
    useSessionStore.getState().stopSession();
  }, []);

  return { start, stop };
}

function generateSessionId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${ts}-${rand}`;
}
