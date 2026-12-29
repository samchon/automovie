import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Outward-rounded product of two nonnegative binary64 numbers (`0 * x === 0`,
 * positive underflow rounds up to `Number.MIN_VALUE`).
 */
export function upperProduct(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  const raw: number = a * b;
  if (raw === 0) return Number.MIN_VALUE;
  return raw === Infinity ? Infinity : AutoMovieGeometryMath.adjacentFloat64(raw, true);
}
