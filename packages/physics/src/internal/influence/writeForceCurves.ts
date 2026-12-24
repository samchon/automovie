import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IForceFit } from "./IForceFit";

/**
 * Write the pieces of forces as stored curves over a whole interval, 0 where nothing acts.
 *
 * All curves share their seconds.
 *
 * @param groups Number of curves, three numbers each.
 */
export function writeForceCurves(
  { times, coefficients }: IForceFit,
  groups: number,
  { start, end }: IAutoMovieMotionInterval,
): readonly IAutoMovieStagedCurve[] {
  const [first, last]: [number, number] = [times[0], times[times.length - 1]];
  const before: number = Number(first > start);
  const after: number = Number(last < end);
  const seconds: Float64Array = Float64Array.from([
    ...(before ? [start] : []),
    ...times,
    ...(after ? [end] : []),
  ]);
  return Array.from({ length: groups }, (_, group) => {
    const out: Float64Array = new Float64Array(12 * (seconds.length - 1));
    for (const [piece, own] of coefficients.entries())
      out.set(own.subarray(12 * group, 12 * group + 12), 12 * (piece + before));
    return { kind: "place", width: 3, times: seconds, coefficients: out };
  });
}
