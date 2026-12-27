import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Least binary64 upper bound of a sum used to dismiss a clearance candidate.
 * FastTwoSum recovers the signed remainder so an exact tie stays a tie.
 */
export function upperSum(a: number, b: number): number {
  const sum = a + b;
  if (sum === Infinity || a === -Infinity || b === -Infinity) return sum;
  if (sum === -Infinity) return -Number.MAX_VALUE;
  const low = Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a;
  if (low <= 0) return sum;
  return sum === Number.MAX_VALUE ? Infinity : AutoMovieGeometryMath.adjacentFloat64(sum, true);
}
