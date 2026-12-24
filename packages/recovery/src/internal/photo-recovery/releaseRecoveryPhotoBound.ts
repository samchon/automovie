import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";
import { encloseRecoveryPhotoRows } from "./encloseRecoveryPhotoRows";

/**
 * Select the greatest certified wrong-sign gradient of an active coordinate.
 *
 * At an upper bound a positive gradient permits inward descent. Reverse
 * the sign at a lower bound. Use the lower endpoint after applying the
 * sign so that rounding alone cannot release a bound.
 */
export function releaseRecoveryPhotoBound(
  rows: readonly IRecoveryPhotoRow[],
  current: readonly number[],
  active: readonly boolean[],
): number {
  if (!active.includes(true)) return -1;
  const ranges: [number, number][] = encloseRecoveryPhotoRows(rows, current);
  const step: typeof AutoMovieGeometryMath.adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;
  let release: number = -1;
  let violation: number = 0;
  for (const [k, fixed] of active.entries()) {
    if (!fixed) continue;
    let lower: number = 0;
    const sign: number = Math.sign(current[k]!);
    for (const [i, row] of rows.entries()) {
      const coefficient: number = sign * row.nuisance[k]!;
      if (coefficient === 0) continue;
      const residual: number = ranges[i]![coefficient < 0 ? 1 : 0];
      lower = step(lower + step(coefficient * residual, false), false);
    }
    if (lower > violation) {
      violation = lower;
      release = k;
    }
  }
  return release;
}
