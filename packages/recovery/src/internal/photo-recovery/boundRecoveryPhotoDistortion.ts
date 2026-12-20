import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";

/**
 * Bound the spectral norm of the Brown distortion perturbation derivative on a normalized disk.
 *
 * The radial Jacobian perturbation has eigenvalues k1 r² + k2 r⁴
 * and 3 k1 r² + 5 k2 r⁴. The symmetric tangential part has row sums
 * bounded by 8 r (|p1| + |p2|). An outward sum below one gives a
 * positive definite Jacobian throughout the convex disk and hence
 * strict monotonicity. A failed bound leaves injectivity unresolved.
 */
export function boundRecoveryPhotoDistortion(
  lens: IRecoveryPhotoLens,
  radius: number,
): number {
  if (!(Number.isFinite(radius) && radius >= 0)) return Infinity;
  if (lens.distortion === null) return 0;
  if (!lens.distortion.every(Number.isFinite)) return Infinity;
  const [k1, k2, p1, p2] = lens.distortion;
  function up(value: number): number {
    return value < Number.MAX_VALUE
      ? AutoMovieGeometryMath.adjacentFloat64(value, true)
      : Infinity;
  }
  const squared: number = up(radius * radius);
  const first: number = up(up(3 * Math.abs(k1)) * squared);
  const second: number = up(up(5 * Math.abs(k2)) * up(squared * squared));
  const tangential: number = up(
    up(8 * radius) * up(Math.abs(p1) + Math.abs(p2)),
  );
  return up(up(first + second) + tangential);
}
