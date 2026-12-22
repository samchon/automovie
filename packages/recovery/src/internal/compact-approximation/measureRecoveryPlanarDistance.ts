import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * Returns Euclidean distance in millimetres between two points in the same
 * planar frame.
 */
export function measureRecoveryPlanarDistance(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
