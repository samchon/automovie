import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A rounded-zero cross gives the same zero terms in the finite chart.
 */
export function rotationAxesParallel(
  r: IAutoMovieVector3,
  v: IAutoMovieVector3,
): boolean {
  return (
    r.y * v.z - r.z * v.y === 0 &&
    r.z * v.x - r.x * v.z === 0 &&
    r.x * v.y - r.y * v.x === 0
  );
}
