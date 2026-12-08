import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The tree climb's refusal.
 *
 * @param axis The refused parameter's path.
 * @param value The refused value.
 * @param reason Why it is refused.
 * @returns The refusal to throw.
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
