import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Outward-rounded product of two nonnegative binary64 numbers (`0 * x === 0`,
 * positive underflow rounds up to `Number.MIN_VALUE`).
 */
export function upperProduct(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  if (a === 1) return b;
  if (b === 1) return a;
  const raw: number = a * b;
  if (raw === 0) return Number.MIN_VALUE;
  return raw >= Number.MAX_VALUE ? Infinity : AutoMovieGeometryMath.adjacentFloat64(raw, true);
}
