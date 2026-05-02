export type SuggestionKind = "question" | "comment" | "fact";

export interface Suggestion {
  id: string;
  type: SuggestionKind;
  text: string;
  confidence: number;
  createdAt: number;
}

export interface TranscriptSegment {
  id: string;
  speaker: number | null;
  text: string;
  startMs: number;
  endMs: number;
}
