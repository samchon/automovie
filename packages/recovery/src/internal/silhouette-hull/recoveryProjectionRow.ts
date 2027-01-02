import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Evaluate one homogeneous camera row at a point, or bound it over a grid
 * rectangle at fixed z. A null result requires subdivision or exact evaluation.
 */
export function recoveryProjectionRow(
  projection: readonly number[],
  start: number,
  from: Readonly<AutoMovieVector3Tuple>,
  to?: Readonly<AutoMovieVector3Tuple>,
  upper?: boolean,
): number | null {
  const a = projection[start]!;
  const b = projection[start + 1]!;
  const c = projection[start + 2]!;
  const d = projection[start + 3]!;
  const x = to && (a >= 0) === upper ? to[0] : from[0];
  const y = to && (b >= 0) === upper ? to[1] : from[1];
  const z = from[2];
  // Preserve exact parallel projections, including centres on pixel boundaries.
  if (a === 0 && b === 0 && c === 0) return d;
  if (d === 0) {
    if (Math.abs(a) === 1 && b === 0 && c === 0) return a * x;
    if (Math.abs(b) === 1 && a === 0 && c === 0) return b * y;
    if (Math.abs(c) === 1 && a === 0 && b === 0) return c * z;
  }
  const ax = a * x;
  const by = b * y;
  const cz = c * z;
  const largest = Math.max(Math.abs(ax), Math.abs(by), Math.abs(cz), Math.abs(d));
  // A product can overflow before another term cancels it.
  if (largest === Infinity) return null;
  const value = ax + by + cz + d;
  // A partial sum can overflow even when all products fit.
  if (Math.abs(value) === Infinity) return null;
  // In units of the largest term the three products cost at most 3
  // roundings and the partial sums at most 2+3+4. Allow also for rounding
  // the bound and its endpoint, and one subnormal unit per operation.
  const error = 16 * Number.EPSILON * largest + 8 * Number.MIN_VALUE;
  if (upper !== undefined) return upper ? value + error : value - error;
  // At most a factor two of cancellation in the fast point path.
  return error <= 32 * Number.EPSILON * Math.abs(value) ? value : null;
}
