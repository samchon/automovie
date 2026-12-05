import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * A sequence of positive heel beats determines its duration in seconds.
 */
export function beatDuration(beats: number, cadence: number): number {
  const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
    "count",
    beats,
  );
  const duration: number = count / cadence;
  if (!(cadence > 0 && duration > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "cadence",
      value: cadence,
      reason: "the cadence must yield a positive duration",
      fix: "specify a positive number of beats per second",
    });
  return duration;
}
