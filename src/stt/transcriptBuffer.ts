import type { TranscriptSegment } from "@/suggestions/types";

const MAX_SEGMENTS = 200;
const RETENTION_MS = 5 * 60 * 1000;

export class TranscriptBuffer {
  private segments: TranscriptSegment[] = [];

  add(segment: TranscriptSegment) {
    this.segments.push(segment);
    this.evict();
  }

  all(): TranscriptSegment[] {
    return [...this.segments];
  }

  clear() {
    this.segments = [];
  }

  private evict() {
    const now = Date.now();
    while (
      this.segments.length > 0 &&
      (this.segments.length > MAX_SEGMENTS ||
        now - this.segments[0].endMs > RETENTION_MS)
    ) {
      this.segments.shift();
    }
  }
}
