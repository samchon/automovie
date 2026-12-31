import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Downward-rounded quotient `a / b` for `a >= 0`, `b > 0`. */
export function lowerDiv(a: number, b: number): number {
  if (a === 0 || b === Infinity) return 0;
  if (a === Infinity || b === 0) return Infinity;
  const raw: number = a / b;
  if (raw === 0) return 0;
  return raw === Infinity
    ? Number.MAX_VALUE
    : AutoMovieGeometryMath.adjacentFloat64(raw, false);
}
