import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSessionStore } from "@/state/sessionStore";
import { colors, radii, spacing, type } from "@/theme/tokens";

export default function SettingsScreen() {
  const sttMode = useSessionStore((s) => s.sttMode);
  const retention = useSessionStore((s) => s.retention);
  const setSttMode = useSessionStore((s) => s.setSttMode);
  const setRetention = useSessionStore((s) => s.setRetention);
  const reset = useSessionStore((s) => s.reset);

  return (
    <SafeAreaView style={styles.root} edges={["bottom"]}>
      <View style={styles.body}>
        <Section title="Transcription">
          <Row
            title="Local-only mode"
            body="Use Apple's on-device speech recognizer. Disables Claude suggestions and keeps audio off the network."
          >
            <Switch
              value={sttMode === "local"}
              onValueChange={(v) => setSttMode(v ? "local" : "cloud")}
            />
          </Row>
        </Section>

        <Section title="Transcript retention">
          <Row
            title="Save transcripts to device"
            body="Off by default. When off, transcripts are erased when you stop a session."
          >
            <Switch
              value={retention === "disk"}
              onValueChange={(v) => setRetention(v ? "disk" : "memory")}
            />
          </Row>
        </Section>

        <Section title="Data">
          <Pressable onPress={reset} style={styles.destructive}>
            <Text style={styles.destructiveText}>Clear all session data</Text>
          </Pressable>
        </Section>
      </View>
    </SafeAreaView>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Row({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowBody}>{body}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: spacing.lg, gap: spacing.xl },
  section: { gap: spacing.sm },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: type.caption,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  sectionBody: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    gap: spacing.md,
  },
  rowText: { flex: 1, gap: 4 },
  rowTitle: { color: colors.text, fontSize: type.body, fontWeight: "600" },
  rowBody: { color: colors.textMuted, fontSize: type.caption, lineHeight: 18 },
  destructive: { padding: spacing.md, alignItems: "center" },
  destructiveText: { color: colors.recording, fontSize: type.body },
});
