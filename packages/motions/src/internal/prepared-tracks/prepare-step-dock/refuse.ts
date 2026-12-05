import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Report the failed boarding premise in the action's existing refusal form.
 */
export function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis,
    value,
    feasible: null,
    reason,
    fix,
  });
}
