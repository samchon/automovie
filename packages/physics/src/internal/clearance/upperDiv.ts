import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Outward-rounded quotient `a / b` for `a >= 0`, `b > 0`. */
export function upperDiv(a: number, b: number): number {
  if (a === 0) return 0;
  if (a === Infinity || b === 0) return Infinity;
  const raw: number = a / b;
  if (raw === 0) return Number.MIN_VALUE;
  return raw === Infinity ? Infinity : AutoMovieGeometryMath.adjacentFloat64(raw, true);
}
