import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightSpan } from "./IFlightSpan";
import { SHORTEST } from "./SHORTEST";
import { STATE } from "./STATE";

/** Prove the attached limits on a span. Shorten an inconclusive range, keeping the full motion error on both halves. */
export function holdsLimits(
  limits: readonly AutoMoviePhysicsInfluencePreparing.ILimit[],
  { way, from, to, apart }: IFlightSpan,
): boolean {
  if (limits.length === 0) return true;
  const { pace } = way;
  if (!pace) return false;
  const state = new Float64Array(STATE);
  for (const { bound } of limits) {
    if (!bound?.range) return false;
    const { range, knots } = bound;
    const holds = (a: number, b: number, minimum: number): boolean => {
      way.read(a, state, "right");
      const [least, most] = range(a, b, state, pace(a, b), apart);
      if (most <= 0) return true;
      const mid = a + (b - a) / 2;
      return least <= 0 && mid - a >= minimum && mid > a && mid < b &&
        holds(a, mid, minimum) && holds(mid, b, minimum);
    };
    // A discontinuity need not fall on any midpoint. The range includes
    // the right end, so a violation exactly at a cut is still counted.
    let low = 0, high = knots.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (knots[mid]! <= from) low = mid + 1;
      else high = mid;
    }
    let start = from;
    for (; low < knots.length && knots[low]! < to; ++low) {
      const end = knots[low]!;
      if (start < end && !holds(start, end, (end - start) * SHORTEST)) return false;
      start = end;
    }
    if (!holds(start, to, (to - start) * SHORTEST)) return false;
  }
  return true;
}
