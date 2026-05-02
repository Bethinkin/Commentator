import { useCallback, useRef } from "react";
import { recorder } from "@/audio/Recorder";
import { ensureMicPermission } from "@/audio/permissions";
import { DeepgramClient } from "@/stt/DeepgramClient";
import { TranscriptBuffer } from "@/stt/transcriptBuffer";
import { useSessionStore } from "@/state/sessionStore";
import { fetchSttToken, postSegment, postStop } from "@/suggestions/postSegment";
import { LocalSTT } from "@/audio/LocalSTT";

// Stitches Recorder → STT (cloud or local) → session store → Worker DO.
// Returns start/stop callbacks the listening screen can wire to a button.
export function useListener() {
  const dgRef = useRef<DeepgramClient | null>(null);
  const localRef = useRef<LocalSTT | null>(null);
  const bufferRef = useRef<TranscriptBuffer>(new TranscriptBuffer());

  const start = useCallback(async () => {
    const granted = await ensureMicPermission();
    if (!granted) throw new Error("microphone permission denied");

    const sessionId = generateSessionId();
    const store = useSessionStore.getState();
    store.startSession(sessionId);

    bufferRef.current = new TranscriptBuffer();

    if (store.sttMode === "cloud") {
      const token = await fetchSttToken();
      const dg = new DeepgramClient(
        { token },
        {
          onPartial: (text) => useSessionStore.getState().setInterim(text),
          onFinal: (segment) => {
            bufferRef.current.add(segment);
            useSessionStore.getState().appendFinalSegment(segment);
            void postSegment(sessionId, segment);
          },
          onError: (err) => console.warn("deepgram error", err),
          onClose: () => {},
        }
      );
      await dg.connect();
      dgRef.current = dg;

      await recorder.start((event) => {
        dg.sendFrame(event.pcm);
      });
    } else {
      const local = new LocalSTT({
        onPartial: (text) => useSessionStore.getState().setInterim(text),
        onFinal: (segment) => {
          bufferRef.current.add(segment);
          useSessionStore.getState().appendFinalSegment(segment);
        },
        onError: (err) => console.warn("local stt error", err),
      });
      await local.start();
      localRef.current = local;
      await recorder.start(() => {
        // The local STT bridge will subscribe to PCM directly in a follow-up;
        // for now the recorder still drives the audio session.
      });
    }
  }, []);

  const stop = useCallback(async () => {
    const store = useSessionStore.getState();
    const sessionId = store.sessionId;

    await recorder.stop();
    dgRef.current?.close();
    dgRef.current = null;
    await localRef.current?.stop();
    localRef.current = null;

    if (sessionId && store.sttMode === "cloud") {
      void postStop(sessionId);
    }
    store.stopSession();
  }, []);

  return { start, stop };
}

function generateSessionId(): string {
  // Compact, URL-safe, sortable session ID. crypto.randomUUID is available
  // on Hermes via the `react-native-get-random-values` polyfill if needed.
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${ts}-${rand}`;
}
