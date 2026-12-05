import { max } from "./max";
import { MAX_COMF as HUMAN_FINGERING_MAX_COMF } from "./MAX_COMF";
import { min } from "./min";
import { MAX_REL as HUMAN_FINGERING_MAX_REL } from "./MAX_REL";

/** Rules 1-3 on an interval i played f then g, inside the practical span. */
export function spanPoints(f: number, g: number, i: number): number {
  let points: number = 0;
  // 1. Stretch.
  const maxComf: number = max(HUMAN_FINGERING_MAX_COMF, f, g);
  const minComf: number = min(HUMAN_FINGERING_MAX_COMF, f, g);
  if (i > maxComf) points += 2 * (i - maxComf);
  if (i < minComf) points += 2 * (minComf - i);
  // 2. Small-Span and 3. Large-Span, one point a semitone with the thumb and
  // two without (interchanged when f > g, which leaves their sum unchanged).
  const maxRel: number = max(HUMAN_FINGERING_MAX_REL, f, g);
  const minRel: number = min(HUMAN_FINGERING_MAX_REL, f, g);
  const rate: number = f === 1 || g === 1 ? 1 : 2;
  if (i < minRel) points += rate * (minRel - i);
  if (i > maxRel) points += rate * (i - maxRel);
  return points;
}
