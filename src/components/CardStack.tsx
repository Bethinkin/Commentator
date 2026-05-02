import { useEffect, useState } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSessionStore } from "@/state/sessionStore";
import { SuggestionCard } from "@/components/SuggestionCard";
import { postFeedback } from "@/suggestions/postSegment";
import { spacing } from "@/theme/tokens";

const SCREEN_W = Dimensions.get("window").width;
const SWIPE_THRESHOLD = SCREEN_W * 0.25;
const AGE_OUT_MS = 25_000;
const TICK_MS = 1_000;

export function CardStack() {
  const suggestions = useSessionStore((s) => s.suggestions);
  const sessionId = useSessionStore((s) => s.sessionId);
  const used = useSessionStore((s) => s.usedSuggestionIds);
  const dismissed = useSessionStore((s) => s.dismissedSuggestionIds);
  const markUsed = useSessionStore((s) => s.markUsed);
  const dismiss = useSessionStore((s) => s.dismiss);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const visible = suggestions
    .filter((s) => !used.has(s.id) && !dismissed.has(s.id))
    .filter((s) => now - s.createdAt < AGE_OUT_MS)
    .slice(0, 3);

  if (visible.length === 0) {
    return <View style={styles.empty} />;
  }

  return (
    <View style={styles.stack}>
      {visible
        .slice(1)
        .reverse()
        .map((s, idx) => (
          <View
            key={s.id}
            style={[
              styles.peek,
              {
                transform: [
                  { translateY: -12 * (visible.length - 1 - idx) },
                  { scale: 1 - 0.04 * (visible.length - 1 - idx) },
                ],
                zIndex: idx,
              },
            ]}
          >
            <SuggestionCard suggestion={s} faded />
          </View>
        ))}

      <SwipeableTopCard
        key={visible[0].id}
        suggestion={visible[0]}
        onUsed={() => {
          markUsed(visible[0].id);
          if (sessionId) void postFeedback(sessionId, visible[0].id, "used");
        }}
        onDismiss={() => {
          dismiss(visible[0].id);
          if (sessionId) void postFeedback(sessionId, visible[0].id, "dismissed");
        }}
      />
    </View>
  );
}

interface TopCardProps {
  suggestion: ReturnType<typeof useSessionStore.getState>["suggestions"][number];
  onUsed: () => void;
  onDismiss: () => void;
}

function SwipeableTopCard({ suggestion, onUsed, onDismiss }: TopCardProps) {
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(1);

  const finish = (direction: 1 | -1, cb: () => void) => {
    "worklet";
    translateX.value = withTiming(
      direction * SCREEN_W * 1.2,
      { duration: 220, easing: Easing.out(Easing.quad) }
    );
    opacity.value = withTiming(0, { duration: 220 }, () => {
      runOnJS(cb)();
    });
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
    })
    .onEnd((e) => {
      if (e.translationX > SWIPE_THRESHOLD) {
        finish(1, onUsed);
      } else if (e.translationX < -SWIPE_THRESHOLD) {
        finish(-1, onDismiss);
      } else {
        translateX.value = withSpring(0, { damping: 18 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      {
        rotate: `${interpolate(
          translateX.value,
          [-SCREEN_W, 0, SCREEN_W],
          [-8, 0, 8]
        )}deg`,
      },
    ],
    opacity: opacity.value,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.topCard, animatedStyle]}>
        <SuggestionCard suggestion={suggestion} prominent />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stack: { flex: 1, justifyContent: "flex-end", paddingBottom: spacing.lg },
  empty: { flex: 1 },
  topCard: { width: "100%" },
  peek: { position: "absolute", left: 0, right: 0, bottom: 0 },
});
