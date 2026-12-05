import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** A failed join names the missing support or the discontinuous bone. */
export function fail(axis: string, value: unknown, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "cut",
    axis,
    value,
    reason,
    fix: "cut on a shared ground stance and continue directly from the cut second",
  });
}
