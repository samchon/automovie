import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * Remove horizontal camera skew from a pixel coordinate before zero-skew PnP.
 *
 * For an upper-triangular pinhole matrix `K = [[fx, s, cx], [0, fy, cy], [0, 0, 1]]`,
 * the pixel relation `u = fx * x + s * y + cx` and `v = fy * y + cy` yields
 * `u' = u - (s / fy) * (v - cy) = fx * x + cx`, leaving `v` unchanged while
 * mapping onto the zero-skew pinhole chart `[[fx, 0, cx], [0, fy, cy], [0, 0, 1]]`.
 *
 * Adapted from `google/GNM` commit `786bc242b0c37c40009c585baf5de4a3ee1c4539`
 * (`gnm/prediction/fitter/initialization/pnp.py:424-432`, Apache-2.0).
 *
 * @reference [GNM](https://github.com/google/GNM): the pixel without skew
 * @param pixel Observed pixel `[u, v]` in the skewed pinhole chart.
 * @param matrix Row-major 3x3 pinhole calibration matrix `K` with `fy > 0`.
 * @returns Un-sheared pixel `[u', v]` in the equivalent zero-skew chart.
 */
export function unshearRecoveryCameraPixel(
  pixel: Readonly<AutoMovieVector2Tuple>,
  matrix: readonly number[],
): AutoMovieVector2Tuple {
  const skew: number = matrix[1]!;
  if (skew === 0) return [pixel[0], pixel[1]];
  const fy: number = matrix[4]!;
  const cy: number = matrix[5]!;
  return [pixel[0] - (skew / fy) * (pixel[1] - cy), pixel[1]];
}
