import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The crossing's affordance refusal.
 * Parameter axis: The refused parameter's path.
 * Parameter value: The refused value.
 * Parameter reason: Why it is refused.
 * Returns: The refusal to throw.
 */
export function refusal(
  axis: string,
  value: string,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "align the approach and select a reachable fixed crossing geometry",
  });
}
