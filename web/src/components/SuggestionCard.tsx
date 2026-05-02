import type { CSSProperties } from "react";
import type { Suggestion } from "@/suggestions/types";
import { colors, radii, spacing, type } from "@/theme/tokens";

interface Props {
  suggestion: Suggestion;
  prominent?: boolean;
  faded?: boolean;
  style?: CSSProperties;
}

const TYPE_COLORS: Record<Suggestion["type"], string> = {
  question: colors.question,
  comment: colors.comment,
  fact: colors.fact,
};
const TYPE_LABEL: Record<Suggestion["type"], string> = {
  question: "Ask",
  comment: "Say",
  fact: "Fact",
};

export function SuggestionCard({ suggestion, prominent, faded, style }: Props) {
  const accent = TYPE_COLORS[suggestion.type];
  const cardStyle: CSSProperties = {
    background: prominent ? colors.surfaceElevated : colors.surface,
    borderRadius: radii.lg,
    padding: prominent ? `${spacing.xl}px ${spacing.lg}px` : spacing.lg,
    borderLeft: `4px solid ${accent}`,
    opacity: faded ? 0.55 : 1,
    display: "flex",
    flexDirection: "column",
    gap: spacing.sm,
    ...style,
  };
  return (
    <div style={cardStyle}>
      <div style={{ display: "flex", alignItems: "center", gap: spacing.sm }}>
        <span
          style={{
            color: accent,
            fontSize: type.caption,
            fontWeight: 700,
            letterSpacing: 0.5,
          }}
        >
          {TYPE_LABEL[suggestion.type]}
        </span>
        <span
          style={{
            width: 3,
            height: 3,
            borderRadius: "50%",
            background: colors.textMuted,
          }}
        />
        <span style={{ color: colors.textMuted, fontSize: type.caption }}>
          {Math.round(suggestion.confidence * 100)}%
        </span>
      </div>
      <div
        style={{
          color: colors.text,
          fontSize: prominent ? type.title : type.body,
          lineHeight: prominent ? "30px" : "24px",
        }}
      >
        {suggestion.text}
      </div>
    </div>
  );
}
