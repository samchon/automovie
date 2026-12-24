import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";
import { exactRecoveryPhotoZero } from "./exactRecoveryPhotoZero";

/** Enclose original row residuals for release signs and feasible upper bounds. */
export function encloseRecoveryPhotoRows(
  rows: readonly IRecoveryPhotoRow[],
  compensation: readonly number[],
): [number, number][] {
  const step: typeof AutoMovieGeometryMath.adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;
  return rows.map((row: IRecoveryPhotoRow): [number, number] => {
    let low: number = row.target;
    let high: number = low;
    for (let k: number = 0; k < compensation.length; k++) {
      if (compensation[k] === 0 || row.nuisance[k] === 0) continue;
      const product: number = row.nuisance[k]! * compensation[k]!;
      low = step(low + step(product, false), false);
      high = step(high + step(product, true), true);
    }
    if (low < 0 && high > 0 &&
        exactRecoveryPhotoZero(row.target, compensation, (k: number): number => row.nuisance[k]!))
      return [0, 0];
    return [low, high];
  });
}
