import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/**
 * A degree curve's coefficients in radians.
 */
export function radiansHumanCurve(
  curve: IAutoMovieMotionHumanPreparedCurve,
): IAutoMovieMotionHumanPreparedCurve {
  return {
    ...curve,
    coefficients: curve.coefficients.map(
      (value: number): number => (value * Math.PI) / 180,
    ),
  };
}
