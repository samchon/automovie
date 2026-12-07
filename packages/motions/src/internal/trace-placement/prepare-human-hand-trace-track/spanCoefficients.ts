import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/** One polynomial segment in the playback curve's local-second basis. */
export function spanCoefficients(
  curve: IAutoMovieMotionHumanPreparedCurve,
  index: number,
): readonly number[] {
  const stride: number = curve.width * (curve.degree + 1);
  return curve.coefficients.slice(index * stride, (index + 1) * stride);
}
