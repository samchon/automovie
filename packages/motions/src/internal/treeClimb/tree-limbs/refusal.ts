import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The tree climb's refusal.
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
    fix: "draw the tree with a lower or thicker branch, or climb a lower one",
  });
}
