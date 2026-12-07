import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A landing instant after its opening one, refused otherwise.
 */
export function admitHumanWarpWindow(time: number, start: number): number {
  if (time <= start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "time",
      value: time,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "a warp lands after its window opens",
      fix: "name a landing instant after the opening instant",
    });
  return time;
}
