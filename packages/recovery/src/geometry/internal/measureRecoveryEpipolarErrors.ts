import { AutoMovieEngineMatrix3 } from "@automovie/engine";
import type { IAutoMovieRecoveryEpipolarErrorsMeasurement } from "@automovie/interface";

/*
 * Measure signed Sampson distance and mean two-sided point-to-line distance in
 * the supplied integer-pixel-centre charts. Undefined lines or nonfinite
 * residuals remain null observations and cannot be counted as inliers. Invalid
 * matrices or nonrepresentable matrix-vector actions throw in the algebra
 * owner. Sampson distance is a local approximation, not reprojection truth.
 */
export function measureRecoveryEpipolarErrors(
  matrix: readonly number[],
  first: readonly (readonly [number, number])[],
  second: readonly (readonly [number, number])[],
): IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult {
  if (first.length !== second.length)
    throw new Error("camera-error: paired points required");
  const transpose: number[] = AutoMovieEngineMatrix3.transpose(matrix);
  return first.map(
    (
      point: readonly [number, number],
      at: number,
    ): {
      signedSampsonPx: number;
      symmetricPointLinePx: number;
    } | null => {
      const other: readonly [number, number] = second[at]!;
      const line2: [number, number, number] = AutoMovieEngineMatrix3.apply(
        matrix,
        [point[0], point[1], 1],
      );
      const line1: [number, number, number] = AutoMovieEngineMatrix3.apply(
        transpose,
        [other[0], other[1], 1],
      );
      const incidence: number =
        other[0] * line2[0] + other[1] * line2[1] + line2[2];
      const norm1: number = Math.hypot(line1[0], line1[1]);
      const norm2: number = Math.hypot(line2[0], line2[1]);
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (norm1 <= 0 || norm2 <= 0 || Math.abs(incidence) === Infinity)
        return null;
      const signedSampsonPx: number = incidence / Math.hypot(norm1, norm2);
      const symmetricPointLinePx: number =
        (Math.abs(incidence) / norm1 + Math.abs(incidence) / norm2) / 2;
      return { signedSampsonPx, symmetricPointLinePx };
    },
  );
}
