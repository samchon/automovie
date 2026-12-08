import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Refuse an option with the supported alternative. */
export function unsupported(
  axis: string,
  value: string | null,
  fix: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: `the level stepping gait does not support ${axis} for this route`,
    fix,
  });
}
