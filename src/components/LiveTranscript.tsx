import { StyleSheet, Text, View } from "react-native";
import { useSessionStore } from "@/state/sessionStore";
import { colors, radii, spacing, type } from "@/theme/tokens";

export function LiveTranscript() {
  const segments = useSessionStore((s) => s.segments);
  const interim = useSessionStore((s) => s.interim);

  const tail = segments.slice(-2);

  return (
    <View style={styles.box}>
      <Text style={styles.heading}>Listening</Text>
      <View style={styles.lines}>
        {tail.map((seg) => (
          <Text key={seg.id} style={styles.final} numberOfLines={2}>
            {seg.text}
          </Text>
        ))}
        {interim ? (
          <Text style={styles.interim} numberOfLines={2}>
            {interim}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
    minHeight: 96,
  },
  heading: {
    color: colors.textMuted,
    fontSize: type.caption,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  lines: { gap: 4 },
  final: { color: colors.text, fontSize: type.caption, lineHeight: 18 },
  interim: {
    color: colors.textMuted,
    fontSize: type.caption,
    lineHeight: 18,
    fontStyle: "italic",
  },
});
