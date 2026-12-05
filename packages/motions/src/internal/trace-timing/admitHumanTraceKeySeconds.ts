import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Keep the authored closing second and require distinct seconds for all keys. */
export function admitHumanTraceKeySeconds(times: number[], end: number): readonly number[] {
  times[times.length - 1] = end;
  if (
    !(end < Infinity) ||
    times.some((time: number, i: number): boolean => i > 0 && !(time > times[i - 1]!))
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: end,
      reason: "the stroke has no distinct finite seconds for each point",
      fix: "give the stroke a longer positive window or separate its points in time",
    });
  return times;
}
