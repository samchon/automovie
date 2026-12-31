import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperSum } from "../clearance/upperSum";

/**
 * When only the size of a smooth part is bounded, include it in the remainder.
 * Its deviation from the line through its ends is at most twice that size.
 */
export function boundedChange(
  change: AutoMoviePhysicsInfluencePreparing.IChange,
): AutoMoviePhysicsInfluencePreparing.IChange {
  const [size = Infinity, rate = Infinity, bend = Infinity] = change.terms;
  return size < Infinity && rate === Infinity && bend === Infinity
    ? { terms: [0, 0, 0], rest: upperSum(size, change.rest) }
    : change;
}
