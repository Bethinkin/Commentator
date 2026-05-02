import { useSessionStore } from "@/state/store";
import { colors, radii, spacing, type } from "@/theme/tokens";

export function LiveTranscript() {
  const segments = useSessionStore((s) => s.segments);
  const interim = useSessionStore((s) => s.interim);
  const tail = segments.slice(-2);

  return (
    <div
      style={{
        background: colors.surface,
        borderRadius: radii.md,
        padding: spacing.md,
        display: "flex",
        flexDirection: "column",
        gap: spacing.sm,
        minHeight: 96,
      }}
    >
      <div
        style={{
          color: colors.textMuted,
          fontSize: type.caption,
          fontWeight: 700,
          letterSpacing: 0.5,
          textTransform: "uppercase",
        }}
      >
        Listening
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {tail.map((seg) => (
          <div
            key={seg.id}
            style={{
              color: colors.text,
              fontSize: type.caption,
              lineHeight: "18px",
            }}
          >
            {seg.text}
          </div>
        ))}
        {interim ? (
          <div
            style={{
              color: colors.textMuted,
              fontSize: type.caption,
              lineHeight: "18px",
              fontStyle: "italic",
            }}
          >
            {interim}
          </div>
        ) : null}
      </div>
    </div>
  );
}
