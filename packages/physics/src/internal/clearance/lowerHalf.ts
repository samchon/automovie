import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Downward-rounded half of a binary64 number (handles subnormal odd bits). */
export function lowerHalf(a: number): number {
  if (a === 0 || a === Infinity || a === -Infinity) return a;
  const half: number = a / 2;
  return half * 2 > a ? AutoMovieGeometryMath.adjacentFloat64(half, false) : half;
}
