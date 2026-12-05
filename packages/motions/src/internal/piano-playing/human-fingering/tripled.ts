import { max } from "./max";
import { MAX_COMF as HUMAN_FINGERING_MAX_COMF } from "./MAX_COMF";
import { min } from "./min";
import { MAX_PRAC as HUMAN_FINGERING_MAX_PRAC } from "./MAX_PRAC";

/** Rules 4, 5 and 7 on notes k, k + 1, k + 2 played e, f, g. */
export function tripled(
  e: number,
  f: number,
  g: number,
  k: number,
  sign: number,
  pitches: readonly number[],
): number {
  let points: number = 0;
  const i: number = sign * (pitches[k + 2]! - pitches[k]!);
  const maxComf: number = max(HUMAN_FINGERING_MAX_COMF, e, g);
  const minComf: number = min(HUMAN_FINGERING_MAX_COMF, e, g);
  if (i > maxComf || i < minComf) {
    // 4. Position-Change-Count: a full change where the thumb pivots between
    // the two pitches past the practical span, else a half change.
    const between: boolean =
      (pitches[k + 1]! - pitches[k]!) * (pitches[k + 2]! - pitches[k + 1]!) > 0;
    const full: boolean =
      f === 1 &&
      between &&
      (i > max(HUMAN_FINGERING_MAX_PRAC, e, g) || i < min(HUMAN_FINGERING_MAX_PRAC, e, g));
    points += full ? 2 : 1;
    // 5. Position-Change-Size.
    points += i > maxComf ? i - maxComf : minComf - i;
  } else if (pitches[k] === pitches[k + 2] && e !== g)
    // Changing fingers on a repeated note with one intervening note: a half
    // change of zero size.
    points += 1;
  // 7. Three-Four-Five.
  if (e >= 3 && f >= 3 && g >= 3 && e !== f && f !== g && e !== g) points += 1;
  return points;
}
