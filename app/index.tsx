import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSessionStore } from "@/state/sessionStore";
import { useListener } from "@/audio/useListener";
import { useSuggestions } from "@/suggestions/useSuggestions";
import { CardStack } from "@/components/CardStack";
import { LiveTranscript } from "@/components/LiveTranscript";
import { RecordingIndicator } from "@/components/RecordingIndicator";
import { colors, radii, spacing, type } from "@/theme/tokens";

export default function ListeningScreen() {
  const isRecording = useSessionStore((s) => s.isRecording);
  const consentAcceptedAt = useSessionStore((s) => s.consentAcceptedAt);
  const sttMode = useSessionStore((s) => s.sttMode);
  const { start, stop } = useListener();
  useSuggestions();

  useEffect(() => {
    if (!consentAcceptedAt) {
      router.push("/consent");
    }
  }, [consentAcceptedAt]);

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Commentator</Text>
        <Link href="/settings" asChild>
          <Pressable hitSlop={12}>
            <Text style={styles.settingsLink}>Settings</Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.body}>
        {isRecording ? (
          <>
            <RecordingIndicator onPause={stop} />
            <LiveTranscript />
            <View style={styles.cards}>
              <CardStack />
            </View>
            {sttMode === "local" ? (
              <Text style={styles.localHint}>
                Local mode: transcription only — Claude suggestions are off for privacy.
              </Text>
            ) : null}
          </>
        ) : (
          <View style={styles.idle}>
            <Text style={styles.idleHeading}>Ready to listen</Text>
            <Text style={styles.idleBody}>
              Tap below to start. Make sure everyone in the conversation has agreed.
            </Text>
            <Pressable
              onPress={() => {
                start().catch((err) => console.warn("start failed", err));
              }}
              style={({ pressed }) => [
                styles.cta,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={styles.ctaText}>Start listening</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: { color: colors.text, fontSize: type.title, fontWeight: "700" },
  settingsLink: { color: colors.textMuted, fontSize: type.body },
  body: { flex: 1, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md },
  idle: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md },
  idleHeading: {
    color: colors.text,
    fontSize: type.display,
    fontWeight: "700",
  },
  idleBody: {
    color: colors.textMuted,
    fontSize: type.body,
    textAlign: "center",
    paddingHorizontal: spacing.lg,
    lineHeight: 24,
  },
  cta: {
    marginTop: spacing.lg,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
  },
  ctaText: { color: colors.text, fontSize: type.body, fontWeight: "700" },
  cards: { flex: 1 },
  localHint: {
    color: colors.textMuted,
    fontSize: type.caption,
    textAlign: "center",
  },
});
