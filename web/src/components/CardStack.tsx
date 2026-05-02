import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useSessionStore } from "@/state/store";
import { SuggestionCard } from "./SuggestionCard";
import { postFeedback } from "@/suggestions/client";
import { spacing } from "@/theme/tokens";
import type { Suggestion } from "@/suggestions/types";

const AGE_OUT_MS = 25_000;
const SWIPE_THRESHOLD_RATIO = 0.25;

export function CardStack() {
  const suggestions = useSessionStore((s) => s.suggestions);
  const used = useSessionStore((s) => s.usedSuggestionIds);
  const dismissed = useSessionStore((s) => s.dismissedSuggestionIds);
  const sessionId = useSessionStore((s) => s.sessionId);
  const markUsed = useSessionStore((s) => s.markUsed);
  const dismiss = useSessionStore((s) => s.dismiss);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const visible = suggestions
    .filter((s) => !used.has(s.id) && !dismissed.has(s.id))
    .filter((s) => now - s.createdAt < AGE_OUT_MS)
    .slice(0, 3);

  if (visible.length === 0) {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#5A5A6A",
          fontSize: 14,
        }}
      >
        Listening for something to riff on…
      </div>
    );
  }

  const top = visible[0];
  const peek = visible.slice(1);

  return (
    <div
      style={{
        flex: 1,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        paddingBottom: spacing.lg,
      }}
    >
      {peek.map((s, idx) => {
        const depth = idx + 1;
        return (
          <div
            key={s.id}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: spacing.lg + 12 * depth,
              transform: `scale(${1 - 0.04 * depth})`,
              zIndex: -depth,
            }}
          >
            <SuggestionCard suggestion={s} faded />
          </div>
        );
      })}

      <SwipeableCard
        key={top.id}
        suggestion={top}
        onUsed={() => {
          markUsed(top.id);
          if (sessionId) void postFeedback(sessionId, top.id, "used");
        }}
        onDismiss={() => {
          dismiss(top.id);
          if (sessionId) void postFeedback(sessionId, top.id, "dismissed");
        }}
      />
    </div>
  );
}

interface SwipeableProps {
  suggestion: Suggestion;
  onUsed: () => void;
  onDismiss: () => void;
}

function SwipeableCard({ suggestion, onUsed, onDismiss }: SwipeableProps) {
  const [dx, setDx] = useState(0);
  const [animating, setAnimating] = useState(false);
  const dragStartX = useRef<number | null>(null);
  const widthRef = useRef<number>(typeof window !== "undefined" ? window.innerWidth : 0);

  useEffect(() => {
    const handler = () => (widthRef.current = window.innerWidth);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const onPointerDown = (e: ReactPointerEvent) => {
    if (animating) return;
    dragStartX.current = e.clientX;
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    if (dragStartX.current === null) return;
    setDx(e.clientX - dragStartX.current);
  };
  const onPointerUp = () => {
    if (dragStartX.current === null) return;
    dragStartX.current = null;
    const threshold = widthRef.current * SWIPE_THRESHOLD_RATIO;
    if (dx > threshold) {
      flyOff(1, onUsed);
    } else if (dx < -threshold) {
      flyOff(-1, onDismiss);
    } else {
      setAnimating(true);
      setDx(0);
      setTimeout(() => setAnimating(false), 200);
    }
  };

  const flyOff = (direction: 1 | -1, after: () => void) => {
    setAnimating(true);
    setDx(direction * widthRef.current * 1.2);
    setTimeout(() => {
      after();
      setDx(0);
      setAnimating(false);
    }, 220);
  };

  const rotation = (dx / widthRef.current) * 12;
  const transform = `translate3d(${dx}px, 0, 0) rotate(${rotation}deg)`;
  const transition = animating ? "transform 220ms ease-out, opacity 220ms" : "none";
  const opacity = Math.max(0, 1 - Math.abs(dx) / (widthRef.current * 0.8));

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{
        touchAction: "pan-y",
        transform,
        transition,
        opacity,
        userSelect: "none",
        cursor: "grab",
      }}
    >
      <SuggestionCard suggestion={suggestion} prominent />
      <SwipeHints dx={dx} />
    </div>
  );
}

function SwipeHints({ dx }: { dx: number }) {
  const opacity = Math.min(1, Math.abs(dx) / 120);
  if (Math.abs(dx) < 8) return null;
  const useLeft = dx > 0;
  return (
    <div
      style={{
        marginTop: 8,
        textAlign: useLeft ? "left" : "right",
        color: useLeft ? "#30D158" : "#FF453A",
        opacity,
        fontSize: 13,
        fontWeight: 600,
        letterSpacing: 0.5,
      }}
    >
      {useLeft ? "USED" : "DISMISS"}
    </div>
  );
}
