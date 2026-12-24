import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";
import { exactRecoveryPhotoZero } from "./exactRecoveryPhotoZero";

/**
 * Bound the linearized residual norm over a box of nuisance changes.
 *
 * For any vector u and |y_k| ≤ r_k, Cauchy–Schwarz bounds ‖j + By‖
 * below by (uᵀj − Σ r_k |uᵀB_k|)/‖u‖. This dual bound holds for any
 * computed direction, including one from an inaccurate decomposition.
 * See Boyd and Vandenberghe, Convex Optimization, §5.1 and example 5.6.
 * https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf
 *
 * Enclose each binary64 operation on the original rows outward. The
 * enclosure covers arithmetic on those inputs. Errors in constructing
 * the derivatives or the bounds require separate physical validation.
 *
 * @returns A certified floor, or null when an unbounded coordinate
 *   has no structural orthogonality proof for this direction.
 * @throws When an outward endpoint is unrepresentable.
 */
export function boundRecoveryPhotoSignal(
  rows: readonly IRecoveryPhotoRow[],
  radii: readonly (number | null)[],
  direction: readonly number[],
): number | null {
  const step: typeof AutoMovieGeometryMath.adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;
  let numerator: number = 0;
  let squaredNorm: number = 0;
  for (let i: number = 0; i < rows.length; i++) {
    const u: number = direction[i]!;
    numerator = step(numerator + step(u * rows[i]!.target, false), false);
    squaredNorm = step(squaredNorm + step(u * u, true), true);
  }
  for (const [k, radius] of radii.entries()) {
    if (numerator <= 0 && radius !== null && radius !== Infinity) continue;
    let low: number = 0;
    let high: number = 0;
    for (let i: number = 0; i < rows.length; i++) {
      const entry: number = rows[i]!.nuisance[k]!;
      if (entry === 0 || direction[i] === 0) continue;
      const product: number = direction[i]! * entry;
      low = step(low + step(product, false), false);
      high = step(high + step(product, true), true);
    }
    if (low === 0 && high === 0) continue;
    if (low <= 0 && high >= 0 &&
        exactRecoveryPhotoZero(0, direction, (i: number): number => rows[i]!.nuisance[k]!))
      continue;
    if (radius === null || radius === Infinity) return null;
    const penalty: number = radius * Math.max(-low, high);
    numerator =
      penalty >= numerator ? 0 : step(numerator - step(penalty, true), false);
  }
  if (numerator <= 0) return 0;
  // AM–GM bounds ‖u‖ above for any positive t. A power-of-two
  // scaling of u preserves exact cancellations in the original chart.
  const t: number = Math.sqrt(squaredNorm);
  const upper: number = step(
    step(t + step(squaredNorm / t, true), true) / 2,
    true,
  );
  return Math.max(0, step(numerator / upper, false));
}
