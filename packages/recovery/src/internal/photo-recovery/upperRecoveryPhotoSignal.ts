import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";
import { encloseRecoveryPhotoRows } from "./encloseRecoveryPhotoRows";

/**
 * Enclose the Euclidean residual norm from above at a feasible change.
 *
 * Each row sum gets two outward endpoints. For the scaled sum of squares
 * q and any positive t, sqrt(q) ≤ (t + q/t)/2 by AM–GM. Use the rounded
 * root only to choose t. The proof depends solely on outward arithmetic.
 */
export function upperRecoveryPhotoSignal(
  rows: readonly IRecoveryPhotoRow[],
  compensation: readonly number[],
): number {
  const step: typeof AutoMovieGeometryMath.adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;
  const magnitudes: number[] = [];
  let scale: number = 0;
  for (const [low, high] of encloseRecoveryPhotoRows(rows, compensation)) {
    const value: number = Math.max(-low, high);
    if (value === 0) continue;
    magnitudes.push(value);
    scale = Math.max(scale, value);
  }
  if (magnitudes.length < 2) return scale;
  let q: number = 0;
  for (const value of magnitudes) {
    const ratio: number = step(value / scale, true);
    q = step(q + step(ratio * ratio, true), true);
  }
  const t: number = Math.sqrt(q);
  const root: number = step(step(t + step(q / t, true), true) / 2, true);
  return step(scale * root, true);
}
