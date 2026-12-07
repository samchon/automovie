import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Compare three millimetre coefficient components exactly. */
export function sameRecoveryCurvePoint(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}
