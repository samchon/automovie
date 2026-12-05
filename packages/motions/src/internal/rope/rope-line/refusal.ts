import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The rope crossings' refusal.
 * Parameter axis: The refused parameter's path.
 * Parameter value: The refused value.
 * Parameter reason: Why it is refused.
 * Returns: The refusal to throw.
 */
export function refusal(
  axis: string,
  value: unknown,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis,
    value,
    reason,
    fix: "stage a longer rope or a nearer landing",
  });
}
