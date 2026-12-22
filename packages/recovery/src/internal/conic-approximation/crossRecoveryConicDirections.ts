import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** Returns the signed determinant of two planar vectors. */
export function crossRecoveryConicDirections(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
): number {
  return a[0] * b[1] - a[1] * b[0];
}
