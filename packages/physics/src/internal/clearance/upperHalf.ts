import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Outward-rounded half of a nonnegative binary64 number (handles subnormal odd bits and underflow). */
export function upperHalf(a: number): number {
  if (a === 0 || a === Infinity) return a;
  const half: number = a / 2;
  return half * 2 < a ? AutoMovieGeometryMath.adjacentFloat64(half, true) : half;
}
