import { useState } from "react";
import { useListener, type StartError } from "@/audio/useListener";
import { useSuggestions } from "@/suggestions/stream";
import { useSessionStore } from "@/state/store";
import { clearPassword } from "@/lib/env";
import { CardStack } from "./CardStack";
import { LiveTranscript } from "./LiveTranscript";
import { RecordingIndicator } from "./RecordingIndicator";
import { colors, radii, spacing, type } from "@/theme/tokens";

interface Props {
  onAuthFailed: () => void;
}

const ERROR_COPY: Record<StartError, string> = {
  auth: "Wrong password — please sign in again.",
  mic: "Couldn't access the microphone. Check your browser permissions.",
  stt: "Couldn't reach the transcription service. Try again in a moment.",
  unknown: "Something went wrong. Try again.",
};

export function ListeningScreen({ onAuthFailed }: Props) {
  const isRecording = useSessionStore((s) => s.isRecording);
  const { start, stop } = useListener();
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  useSuggestions();

  const handleStart = async () => {
    setStarting(true);
    setError(null);
    const result = await start();
    setStarting(false);
    if (result === "auth") {
      clearPassword();
      onAuthFailed();
      return;
    }
    if (result) setError(ERROR_COPY[result]);
  };

  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: spacing.lg,
        gap: spacing.md,
      }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ color: colors.text, fontSize: type.title, fontWeight: 700 }}>
          Commentator
        </div>
        <button
          onClick={() => {
            clearPassword();
            onAuthFailed();
          }}
          style={{
            background: "none",
            border: "none",
            color: colors.textMuted,
            fontSize: type.body,
            cursor: "pointer",
          }}
        >
          Sign out
        </button>
      </header>

      {isRecording ? (
        <>
          <RecordingIndicator onPause={stop} />
          <LiveTranscript />
          <CardStack />
        </>
      ) : (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: spacing.md,
            textAlign: "center",
          }}
        >
          <div
            style={{
              color: colors.text,
              fontSize: type.display,
              fontWeight: 700,
            }}
          >
            Ready to listen
          </div>
          <div
            style={{
              color: colors.textMuted,
              fontSize: type.body,
              lineHeight: "24px",
              maxWidth: 320,
            }}
          >
            Tap below to start. Make sure everyone in the conversation has agreed.
          </div>
          {error ? (
            <div
              style={{
                color: colors.recording,
                fontSize: type.caption,
                marginTop: spacing.sm,
              }}
            >
              {error}
            </div>
          ) : null}
          <button
            onClick={handleStart}
            disabled={starting}
            style={{
              marginTop: spacing.lg,
              background: colors.accent,
              color: colors.text,
              border: "none",
              borderRadius: radii.pill,
              padding: `${spacing.md}px ${spacing.xl}px`,
              fontSize: type.body,
              fontWeight: 700,
              cursor: starting ? "wait" : "pointer",
              opacity: starting ? 0.7 : 1,
            }}
          >
            {starting ? "Starting…" : "Start listening"}
          </button>
        </div>
      )}
    </div>
  );
}
