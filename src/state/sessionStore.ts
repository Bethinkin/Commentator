import { create } from "zustand";
import type { Suggestion, TranscriptSegment } from "@/suggestions/types";

export type SttMode = "cloud" | "local";

export type RetentionMode = "memory" | "disk";

interface SessionState {
  // Recording lifecycle
  isRecording: boolean;
  startedAt: number | null;
  sessionId: string | null;

  // Settings
  sttMode: SttMode;
  retention: RetentionMode;
  consentAcceptedAt: number | null;
  sessionConsentAcceptedAt: number | null;

  // Live data
  segments: TranscriptSegment[];
  interim: string;
  suggestions: Suggestion[];
  usedSuggestionIds: Set<string>;
  dismissedSuggestionIds: Set<string>;

  // Actions
  startSession: (id: string) => void;
  stopSession: () => void;
  setSttMode: (mode: SttMode) => void;
  setRetention: (mode: RetentionMode) => void;
  acceptConsent: () => void;
  acceptSessionConsent: () => void;
  appendFinalSegment: (segment: TranscriptSegment) => void;
  setInterim: (text: string) => void;
  pushSuggestion: (s: Suggestion) => void;
  markUsed: (id: string) => void;
  dismiss: (id: string) => void;
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  isRecording: false,
  startedAt: null,
  sessionId: null,
  sttMode: "cloud",
  retention: "memory",
  consentAcceptedAt: null,
  sessionConsentAcceptedAt: null,
  segments: [],
  interim: "",
  suggestions: [],
  usedSuggestionIds: new Set(),
  dismissedSuggestionIds: new Set(),

  startSession: (id) =>
    set({
      isRecording: true,
      startedAt: Date.now(),
      sessionId: id,
      segments: [],
      interim: "",
      suggestions: [],
      usedSuggestionIds: new Set(),
      dismissedSuggestionIds: new Set(),
    }),

  stopSession: () => {
    const { retention } = get();
    set({
      isRecording: false,
      startedAt: null,
      sessionId: null,
      interim: "",
      // Memory-only mode wipes transcript on stop. Disk mode keeps it for the
      // RetentionManager to persist before the user reopens the app.
      segments: retention === "memory" ? [] : get().segments,
      suggestions: retention === "memory" ? [] : get().suggestions,
    });
  },

  setSttMode: (mode) => set({ sttMode: mode }),
  setRetention: (mode) => set({ retention: mode }),
  acceptConsent: () => set({ consentAcceptedAt: Date.now() }),
  acceptSessionConsent: () => set({ sessionConsentAcceptedAt: Date.now() }),

  appendFinalSegment: (segment) =>
    set((s) => ({ segments: [...s.segments, segment], interim: "" })),

  setInterim: (text) => set({ interim: text }),

  pushSuggestion: (suggestion) =>
    set((s) => {
      if (s.suggestions.some((existing) => existing.id === suggestion.id)) {
        return s;
      }
      return { suggestions: [suggestion, ...s.suggestions].slice(0, 20) };
    }),

  markUsed: (id) =>
    set((s) => {
      const next = new Set(s.usedSuggestionIds);
      next.add(id);
      return { usedSuggestionIds: next };
    }),

  dismiss: (id) =>
    set((s) => {
      const next = new Set(s.dismissedSuggestionIds);
      next.add(id);
      return { dismissedSuggestionIds: next };
    }),

  reset: () =>
    set({
      isRecording: false,
      startedAt: null,
      sessionId: null,
      segments: [],
      interim: "",
      suggestions: [],
      usedSuggestionIds: new Set(),
      dismissedSuggestionIds: new Set(),
      sessionConsentAcceptedAt: null,
    }),
}));
