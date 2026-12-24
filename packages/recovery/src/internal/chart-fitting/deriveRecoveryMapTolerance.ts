import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Derive the residual that a harmonic map of a chart may keep from the position
 * tolerance of its fit.
 *
 * A residual `r` moves a parameter by at most about `n r` in a mesh of `n`
 * vertices. The returned residual keeps that shift, measured along the longest
 * side of the chart's box, within the tolerance. It never falls below the
 * rounding of a sum over `n` equations.
 */
export function deriveRecoveryMapTolerance(
  verticesMm: readonly Readonly<AutoMovieVector3Tuple>[],
  toleranceMm: number,
): number {
  let extent: number = 0;
  for (let axis: number = 0; axis < 3; axis++) {
    let lower: number = Infinity,
      upper: number = -Infinity;
    for (const point of verticesMm) {
      lower = Math.min(lower, point[axis]!);
      upper = Math.max(upper, point[axis]!);
    }
    extent = Math.max(extent, upper - lower);
  }
  const count: number = Math.max(1, verticesMm.length);
  // A coarse tolerance still keeps a shift below the mean share of one vertex.
  const share: number = Math.min(
    1 / count,
    extent > 0 ? toleranceMm / extent : 1,
  );
  return Math.max(share / count, Number.EPSILON * count);
}
