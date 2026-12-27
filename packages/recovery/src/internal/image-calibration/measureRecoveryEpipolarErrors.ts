import { AutoMovieGeometryMath } from "@automovie/geometry";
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
  if (matrix.length !== 9)
    throw new Error("camera-error: 3x3 epipolar matrix required");
  const m0: number = matrix[0]!;
  const m1: number = matrix[1]!;
  const m2: number = matrix[2]!;
  const m3: number = matrix[3]!;
  const m4: number = matrix[4]!;
  const m5: number = matrix[5]!;
  const m6: number = matrix[6]!;
  const m7: number = matrix[7]!;
  const m8: number = matrix[8]!;
  const len: number = first.length;
  const out: ({
    signedSampsonPx: number;
    symmetricPointLinePx: number;
  } | null)[] = new Array(len);
  for (let at: number = 0; at < len; at++) {
    const pt = first[at]!;
    const other = second[at]!;
    const p0: number = pt[0];
    const p1: number = pt[1];
    const o0: number = other[0];
    const o1: number = other[1];
    const l20: number = m0 * p0 + m1 * p1 + m2;
    const l21: number = m3 * p0 + m4 * p1 + m5;
    const l22: number = m6 * p0 + m7 * p1 + m8;
    const l10: number = m0 * o0 + m3 * o1 + m6;
    const l11: number = m1 * o0 + m4 * o1 + m7;
    const incidence: number = o0 * l20 + o1 * l21 + l22;
    const norm1: number = AutoMovieGeometryMath.hypot(l10, l11);
    const norm2: number = AutoMovieGeometryMath.hypot(l20, l21);
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      norm1 > 0 &&
      norm1 < Infinity &&
      norm2 > 0 &&
      norm2 < Infinity &&
      incidence > -Infinity &&
      incidence < Infinity
    ) {
      const denom: number = AutoMovieGeometryMath.hypot(norm1, norm2);
      const signedSampsonPx: number = incidence / denom;
      const absInc: number = Math.abs(incidence);
      const symmetricPointLinePx: number = (absInc / norm1 +
        absInc / norm2) /
        2;
      if (
        signedSampsonPx > -Infinity &&
        signedSampsonPx < Infinity &&
        symmetricPointLinePx >= 0 &&
        symmetricPointLinePx < Infinity
      ) {
        out[at] = { signedSampsonPx, symmetricPointLinePx };
        continue;
      }
    }
    out[at] = null;
  }
  return out;
}
