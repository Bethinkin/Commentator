import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSessionStore } from "@/state/sessionStore";
import { colors, radii, spacing, type } from "@/theme/tokens";

interface Props {
  onPause: () => void;
}

export function RecordingIndicator({ onPause }: Props) {
  const startedAt = useSessionStore((s) => s.startedAt);
  const sttMode = useSessionStore((s) => s.sttMode);
  const [, force] = useState(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(0.4, { duration: 900 }),
      -1,
      true
    );
  }, [pulse]);

  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  const elapsed = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
  const mm = Math.floor(elapsed / 60).toString().padStart(2, "0");
  const ss = (elapsed % 60).toString().padStart(2, "0");

  return (
    <Pressable
      onPress={onPause}
      style={({ pressed }) => [styles.bar, pressed && { opacity: 0.7 }]}
    >
      <Animated.View style={[styles.dot, dotStyle]} />
      <Text style={styles.timer}>
        {mm}:{ss}
      </Text>
      <View style={styles.modePill}>
        <Text style={styles.modeText}>
          {sttMode === "cloud" ? "Cloud" : "Local"}
        </Text>
      </View>
      <Text style={styles.pause}>Tap to stop</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.recording,
  },
  timer: {
    color: colors.text,
    fontSize: type.body,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  modePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.pill,
  },
  modeText: { color: colors.textMuted, fontSize: type.caption },
  pause: {
    marginLeft: "auto",
    color: colors.textMuted,
    fontSize: type.caption,
  },
});
