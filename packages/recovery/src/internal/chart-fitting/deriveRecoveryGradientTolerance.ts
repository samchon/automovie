import type { IAutoMovieRecoveryChartFitSystem } from "@automovie/interface";

/**
 * Derive the projected-gradient threshold of a normalized fit from the position
 * accuracy its caller asked for, given as a share of the normalization length.
 *
 * With every column scaled to unit length, the smallest eigenvalue `m` of the
 * normal equations is at least the square of the measured condition ratio. A
 * free point whose scaled gradient is `g` lies at most `|g|^2 / 2m` above the
 * optimum, so the returned threshold leaves half a squared share at most. A
 * system with open directions has no such bound and cannot qualify; it is held
 * to the scaled gradient alone. The threshold never falls below the rounding of
 * the gradient itself.
 */
export function deriveRecoveryGradientTolerance(
  share: number,
  system: IAutoMovieRecoveryChartFitSystem.IResult,
): number {
  let inverse: number = 0,
    largestRow: number = 0;
  for (const value of system.diagonal) if (value > 0) inverse += 1 / value;
  for (const row of system.hessian) {
    let sum: number = 0;
    for (const value of row.values()) sum += Math.abs(value);
    largestRow = Math.max(largestRow, sum);
  }
  if (inverse === 0) return share;
  const ratio: number = system.conditionRatio > system.rankTolerance
    ? system.conditionRatio
    : 1;
  return Math.max(
    (share * ratio) / Math.sqrt(3 * inverse),
    Number.EPSILON * largestRow,
  );
}
