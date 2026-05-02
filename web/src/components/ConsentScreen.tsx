import { useState } from "react";
import { useSessionStore } from "@/state/store";
import { colors, radii, spacing, type } from "@/theme/tokens";

export function ConsentScreen() {
  const acceptConsent = useSessionStore((s) => s.acceptConsent);
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div
      style={{
        height: "100%",
        overflow: "auto",
        padding: spacing.lg,
        display: "flex",
        flexDirection: "column",
        gap: spacing.lg,
      }}
    >
      <h1 style={{ margin: 0, color: colors.text, fontSize: type.display, fontWeight: 700 }}>
        Before we listen
      </h1>

      <Section title="What it does">
        Commentator listens to the conversation around you, transcribes it in real time, and surfaces glanceable prompts you might say or ask.
      </Section>
      <Section title="Where data goes">
        Audio streams from your browser directly to Deepgram for transcription. The text is then sent to Anthropic to generate suggestions. The intermediate server only sees text.
      </Section>
      <Section title="Retention">
        Transcripts live in memory only and are erased when you stop the session. Nothing is saved on a server.
      </Section>
      <Section title="Consent of others">
        Recording conversations may require the consent of every party in your jurisdiction. By tapping below you confirm everyone has agreed.
      </Section>

      <button
        onClick={() => setConfirmed((v) => !v)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: spacing.md,
          padding: spacing.md,
          background: colors.surface,
          border: "none",
          borderRadius: radii.md,
          color: colors.text,
          fontSize: type.body,
          textAlign: "left",
          cursor: "pointer",
        }}
      >
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            border: `2px solid ${confirmed ? colors.accent : colors.border}`,
            background: confirmed ? colors.accent : "transparent",
            flexShrink: 0,
          }}
        />
        <span>Everyone present has agreed to be listened to.</span>
      </button>

      <button
        disabled={!confirmed}
        onClick={() => acceptConsent()}
        style={{
          background: colors.accent,
          color: colors.text,
          border: "none",
          borderRadius: radii.pill,
          padding: spacing.md,
          fontSize: type.body,
          fontWeight: 700,
          cursor: confirmed ? "pointer" : "not-allowed",
          opacity: confirmed ? 1 : 0.5,
        }}
      >
        I understand
      </button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: spacing.xs }}>
      <div style={{ color: colors.text, fontSize: type.body, fontWeight: 700 }}>{title}</div>
      <div style={{ color: colors.textMuted, fontSize: type.body, lineHeight: "22px" }}>
        {children}
      </div>
    </div>
  );
}
