import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type { IAutoMovieRecoveryEpipolarErrorsMeasurement } from "@automovie/interface";

/**
 * Measure signed Sampson residual and mean two-sided point-to-line distance
 * in pixels for each pair of observations.
 */
export function measureRecoveryEpipolarErrors(
  matrix: readonly number[],
  first: readonly (readonly [number, number])[],
  second: readonly (readonly [number, number])[],
): IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult {
  if (first.length !== second.length)
    throw new Error("camera-error: paired points required");
  const transpose: number[] = AutoMovieGeometryMatrix3.transpose(matrix);
  return first.map(
    (
      point: readonly [number, number],
      at: number,
    ): {
      signedSampsonPx: number;
      symmetricPointLinePx: number;
    } | null => {
      const other: readonly [number, number] = second[at]!;
      const line2: [number, number, number] = AutoMovieGeometryMatrix3.apply(
        matrix,
        [point[0], point[1], 1],
      );
      const line1: [number, number, number] = AutoMovieGeometryMatrix3.apply(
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
