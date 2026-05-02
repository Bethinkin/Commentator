import { create } from "zustand";
import type { Suggestion, TranscriptSegment } from "@/suggestions/types";

interface SessionState {
  isRecording: boolean;
  startedAt: number | null;
  sessionId: string | null;

  consentAcceptedAt: number | null;

  segments: TranscriptSegment[];
  interim: string;
  suggestions: Suggestion[];
  usedSuggestionIds: Set<string>;
  dismissedSuggestionIds: Set<string>;

  startSession: (id: string) => void;
  stopSession: () => void;
  acceptConsent: () => void;
  appendFinalSegment: (segment: TranscriptSegment) => void;
  setInterim: (text: string) => void;
  pushSuggestion: (s: Suggestion) => void;
  markUsed: (id: string) => void;
  dismiss: (id: string) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  isRecording: false,
  startedAt: null,
  sessionId: null,
  consentAcceptedAt: null,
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

  stopSession: () =>
    set({
      isRecording: false,
      startedAt: null,
      sessionId: null,
      interim: "",
      segments: [],
      suggestions: [],
    }),

  acceptConsent: () => set({ consentAcceptedAt: Date.now() }),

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
}));
