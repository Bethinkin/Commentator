import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSessionStore } from "@/state/sessionStore";
import { colors, radii, spacing, type } from "@/theme/tokens";

export default function ConsentScreen() {
  const acceptConsent = useSessionStore((s) => s.acceptConsent);
  const [confirmed, setConfirmed] = useState(false);

  const onAccept = () => {
    acceptConsent();
    router.back();
  };

  return (
    <SafeAreaView style={styles.root} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.heading}>Before we listen</Text>

        <View style={styles.block}>
          <Text style={styles.blockTitle}>What it does</Text>
          <Text style={styles.blockBody}>
            Commentator listens to the conversation around you, transcribes it
            in real time, and surfaces glanceable prompts you might say or ask.
          </Text>
        </View>

        <View style={styles.block}>
          <Text style={styles.blockTitle}>Where data goes</Text>
          <Text style={styles.blockBody}>
            In Cloud Mode (default), audio streams directly to Deepgram for
            transcription. The text is then sent to Anthropic to generate
            suggestions. Audio bytes never sit in our backend.
          </Text>
          <Text style={styles.blockBody}>
            In Local Mode (Settings → STT Mode), transcription runs on-device
            using Apple Speech, and Claude suggestions are disabled.
          </Text>
        </View>

        <View style={styles.block}>
          <Text style={styles.blockTitle}>Retention</Text>
          <Text style={styles.blockBody}>
            By default, transcripts live in memory only and are erased when you
            stop a session. You can opt into saving them locally in Settings.
          </Text>
        </View>

        <View style={styles.block}>
          <Text style={styles.blockTitle}>Consent of others</Text>
          <Text style={styles.blockBody}>
            Recording conversations may require the consent of every party in
            your jurisdiction. By tapping below, you confirm everyone in the
            conversation has agreed to be listened to.
          </Text>
        </View>

        <Pressable
          onPress={() => setConfirmed((v) => !v)}
          style={styles.checkboxRow}
        >
          <View style={[styles.checkbox, confirmed && styles.checkboxOn]} />
          <Text style={styles.checkboxText}>
            Everyone present has agreed to be listened to.
          </Text>
        </Pressable>

        <Pressable
          onPress={onAccept}
          disabled={!confirmed}
          style={({ pressed }) => [
            styles.cta,
            (!confirmed || pressed) && { opacity: 0.6 },
          ]}
        >
          <Text style={styles.ctaText}>I understand</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: spacing.lg, gap: spacing.lg },
  heading: { color: colors.text, fontSize: type.display, fontWeight: "700" },
  block: { gap: spacing.xs },
  blockTitle: { color: colors.text, fontSize: type.body, fontWeight: "700" },
  blockBody: { color: colors.textMuted, fontSize: type.body, lineHeight: 22 },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
  },
  checkboxOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  checkboxText: { flex: 1, color: colors.text, fontSize: type.body },
  cta: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    alignItems: "center",
  },
  ctaText: { color: colors.text, fontSize: type.body, fontWeight: "700" },
});
