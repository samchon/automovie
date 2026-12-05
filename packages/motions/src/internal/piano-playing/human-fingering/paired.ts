import { max } from "./max";
import { MAX_PRAC as HUMAN_FINGERING_MAX_PRAC } from "./MAX_PRAC";
import { min } from "./min";
import { spanPoints } from "./spanPoints";

/**
 * Rules 1-3, 8, 9 and 12 on two consecutive notes k and k + 1 played f then
 * g; Infinity outside the practical span or on one finger.
 */
export function paired(
  f: number,
  g: number,
  k: number,
  sign: number,
  pitches: readonly number[],
  black: readonly boolean[],
): number {
  if (f === g) return Infinity;
  const i: number = sign * (pitches[k + 1]! - pitches[k]!);
  if (i > max(HUMAN_FINGERING_MAX_PRAC, f, g) || i < min(HUMAN_FINGERING_MAX_PRAC, f, g))
    return Infinity;
  const thumb: boolean = f === 1 || g === 1;
  let points: number = spanPoints(f, g, i);
  // 8. Three-to-Four.
  if (f === 3 && g === 4) points += 1;
  // 9. Four-on-Black: 3 and 4 in either order, 3 on white and 4 on black.
  if ((f === 3 && g === 4) || (f === 4 && g === 3)) {
    const three: boolean = f === 3 ? black[k]! : black[k + 1]!;
    const four: boolean = f === 4 ? black[k]! : black[k + 1]!;
    if (!three && four) points += 1;
  }
  // 12. Thumb-Passing: the thumb passes under a finger, or a finger over the
  // thumb, where the fingers' order runs against the pitches'.
  if (thumb && (g - f) * i < 0) {
    if (black[k] === black[k + 1]) points += 1;
    else {
      const lower: number = pitches[k]! < pitches[k + 1]! ? k : k + 1;
      const upper: number = lower === k ? k + 1 : k;
      const lowerFinger: number = lower === k ? f : g;
      const upperFinger: number = upper === k ? f : g;
      if (!black[lower] && lowerFinger !== 1 && black[upper] && upperFinger === 1)
        points += 3;
    }
  }
  return points;
}
