import { StyleSheet, Text, View } from "react-native";
import type { Suggestion } from "@/suggestions/types";
import { colors, radii, spacing, type } from "@/theme/tokens";

interface Props {
  suggestion: Suggestion;
  prominent?: boolean;
  faded?: boolean;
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

export function SuggestionCard({ suggestion, prominent, faded }: Props) {
  const accent = TYPE_COLORS[suggestion.type];
  return (
    <View
      style={[
        styles.card,
        prominent && styles.cardProminent,
        faded && styles.cardFaded,
        { borderLeftColor: accent },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.label, { color: accent }]}>
          {TYPE_LABEL[suggestion.type]}
        </Text>
        <View style={styles.dot} />
        <Text style={styles.confidence}>
          {Math.round(suggestion.confidence * 100)}%
        </Text>
      </View>
      <Text
        style={[styles.text, prominent && styles.textProminent]}
        numberOfLines={prominent ? 4 : 2}
      >
        {suggestion.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderLeftWidth: 4,
    gap: spacing.sm,
  },
  cardProminent: {
    backgroundColor: colors.surfaceElevated,
    paddingVertical: spacing.xl,
  },
  cardFaded: { opacity: 0.55 },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  label: { fontSize: type.caption, fontWeight: "700", letterSpacing: 0.5 },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.textMuted,
  },
  confidence: { color: colors.textMuted, fontSize: type.caption },
  text: { color: colors.text, fontSize: type.body, lineHeight: 24 },
  textProminent: { fontSize: type.title, lineHeight: 30 },
});
