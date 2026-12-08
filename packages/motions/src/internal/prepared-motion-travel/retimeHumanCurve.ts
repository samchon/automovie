import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/**
 * A prepared curve moved in time, `t' = offset + scale t`: its key times
 * mapped, and each power p of a segment's own seconds divided by scale^p, so
 * the curve reads at t' what it read at t. Its values and origins are kept.
 */
export function retimeHumanCurve(
  curve: IAutoMovieMotionHumanPreparedCurve,
  offset: number,
  scale: number,
): IAutoMovieMotionHumanPreparedCurve {
  return {
    ...curve,
    times: curve.times.map((t: number): number => offset + scale * t),
    coefficients: curve.coefficients.map(
      (value: number, index: number): number =>
        value / Math.pow(scale, index % (curve.degree + 1)),
    ),
  };
}
