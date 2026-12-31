import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperSum } from "./upperSum";

/**
 * Outward-rounded Euclidean norm of a 3-vector, enclosing `hypotBinary64`'s
 * documented `< 3 ulps` rounding error across normal and subnormal ranges.
 */
export function upperHypot3(x: number, y: number, z: number): number {
  if (x === 0 && y === 0 && z === 0) return 0;
  const raw: number = AutoMovieGeometryMath.hypot(x, y, z);
  if (raw === Infinity) return Infinity;
  if (raw === 0) return Number.MIN_VALUE;
  return upperSum(raw, 4 * (Number.EPSILON * raw + Number.MIN_VALUE));
}
