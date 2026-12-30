import { AutoMovieGeometryBinary64Operations as Binary } from "@automovie/geometry";

/** Compare loads per unit area without rounding either quotient at a knot. */
export function comparePressure(
  a: number,
  areaA: number,
  b: number,
  areaB: number,
): number {
  if (areaA === areaB) return a - b;
  const left = a * areaB;
  const right = b * areaA;
  if (left !== right) return left - right;
  return Binary.binary64SumProductsSign([[a, areaB], [-b, areaA]])!;
}
