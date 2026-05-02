import { useEffect, useState } from "react";
import { useSessionStore } from "@/state/store";
import { colors, radii, spacing, type } from "@/theme/tokens";

interface Props {
  onPause: () => void;
}

export function RecordingIndicator({ onPause }: Props) {
  const startedAt = useSessionStore((s) => s.startedAt);
  const [, force] = useState(0);

  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const elapsed = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
  const mm = Math.floor(elapsed / 60).toString().padStart(2, "0");
  const ss = (elapsed % 60).toString().padStart(2, "0");

  return (
    <button
      onClick={onPause}
      style={{
        display: "flex",
        alignItems: "center",
        gap: spacing.sm,
        padding: `${spacing.sm}px ${spacing.md}px`,
        background: colors.surface,
        borderRadius: radii.pill,
        border: "none",
        color: colors.text,
        cursor: "pointer",
        width: "100%",
      }}
    >
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          background: colors.recording,
          animation: "pulse 1.4s ease-in-out infinite",
        }}
      />
      <style>
        {`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }`}
      </style>
      <span style={{ fontSize: type.body, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
        {mm}:{ss}
      </span>
      <span
        style={{
          marginLeft: "auto",
          color: colors.textMuted,
          fontSize: type.caption,
        }}
      >
        Tap to stop
      </span>
    </button>
  );
}
