import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Report a stroke clock the author can correct.
 */
export function refuse(axis: string, value: number, fix: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: "the right-foot damper action cannot be placed",
    fix,
  });
}
