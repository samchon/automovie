import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperSum } from "../clearance/upperSum";

/**
 * Outward-rounded Euclidean norm of a 2-vector, exact for axis-aligned vectors
 * and enclosing `hypotBinary64`'s documented `< 3 ulps` rounding error otherwise.
 */
export function upperHypot2(x: number, z: number): number {
  if (z === 0) return Math.abs(x);
  if (x === 0) return Math.abs(z);
  const raw: number = AutoMovieGeometryMath.hypot(x, z);
  if (raw === Infinity) return Infinity;
  if (raw === 0) return Number.MIN_VALUE;
  return upperSum(raw, 4 * (Number.EPSILON * raw + Number.MIN_VALUE));
}
