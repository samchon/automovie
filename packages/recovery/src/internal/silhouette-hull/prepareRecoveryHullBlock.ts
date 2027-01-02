import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieRecoveryHullView } from "../contracts";

import { recoveryProjectionRow } from "./recoveryProjectionRow";

/**
 * Classify a rectangle of grid points at one depth in the carving box.
 *
 * A positive vote needs the whole rectangle in view. An unseen point casts
 * no vote, so a partly visible rectangle can veto only after subdivision.
 * Use a summed area table only when it costs at most one pixel per grid point
 * and the largest signed sum fits. Build it at the first visible rectangle.
 */
export function prepareRecoveryHullBlock(
  view: IAutoMovieRecoveryHullView,
  points: number,
): (
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
) => "inside" | "outside" | "unseen" | "mixed" {
  const { width, height, projection, coverage } = view;
  let sums: Int32Array | undefined;
  function integrate(): Int32Array {
    const table: Int32Array = new Int32Array(width * height);
    // Two linear interpolations each use two products and a sum. Stay
    // clear of their rounding error at half coverage, including the
    // subtractions that form the weights. Uncertain pixels contribute 0.
    const margin: number = 8 * Number.EPSILON;
    for (let y: number = 0; y < height; ++y) {
      let row: number = 0;
      for (let x: number = 0; x < width; ++x) {
        const at: number = y * width + x;
        const value: number = coverage[at]!;
        if (value >= 0.5 + margin && value <= 1) ++row;
        else if (value <= 0.5 - margin && value >= 0) --row;
        table[at] = row + (y === 0 ? 0 : table[at - width]!);
      }
    }
    return table;
  }
  return (from, to) => {
    const far = recoveryProjectionRow(projection, 8, from, to, true);
    if (far === null) return "mixed";
    if (far <= 0) return "unseen";
    const near = recoveryProjectionRow(projection, 8, from, to, false);
    // The upper endpoint may overflow on adding the row error.
    if (near !== null && near > 0 && far < Infinity) {
      const project = (start: number, upper: boolean): number | null => {
        const value = recoveryProjectionRow(projection, start, from, to, upper);
        if (value === null) return null;
        const depth = (value >= 0) === upper ? near : far;
        if (depth === 1 || value === 0) return value;
        const ratio = value / depth;
        // Division or the outward step beyond the largest value can overflow.
        if (Math.abs(ratio) >= Number.MAX_VALUE) return null;
        return AutoMovieGeometryMath.adjacentFloat64(ratio, upper);
      };
      const u0 = project(0, false);
      const u1 = project(0, true);
      // Overflow requires the scaled point projection before exclusion.
      if (u0 === null || u1 === null || Math.abs(u0) === Infinity || Math.abs(u1) === Infinity) return "mixed";
      if (u1 < 0 || u0 > width) return "unseen";
      const v0 = project(4, false);
      const v1 = project(4, true);
      if (v0 === null || v1 === null || Math.abs(v0) === Infinity || Math.abs(v1) === Infinity) return "mixed";
      if (v1 < 0 || v0 > height) return "unseen";
      // Positive acceptance rejects NaN/overflowing pixel projections before integrating the mask.
      if (
        u0 >= 0 &&
        u1 <= width &&
        v0 >= 0 &&
        v1 <= height &&
        Number.isInteger(width) &&
        Number.isInteger(height) &&
        width * height <= Math.min(points, 0x7fffffff)
      ) {
        const left: number = Math.max(0, Math.floor(u0 - 0.5));
        const right: number = Math.min(width - 1, Math.ceil(u1 - 0.5));
        const top: number = Math.max(0, Math.floor(v0 - 0.5));
        const bottom: number = Math.min(height - 1, Math.ceil(v1 - 0.5));
        sums ??= integrate();
        const table: Int32Array = sums;
        const sum: number =
          table[bottom * width + right]! -
          (left > 0 ? table[bottom * width + left - 1]! : 0) -
          (top > 0 ? table[(top - 1) * width + right]! : 0) +
          (left > 0 && top > 0 ? table[(top - 1) * width + left - 1]! : 0);
        const area: number = (right - left + 1) * (bottom - top + 1);
        return sum === area ? "inside" : sum === -area ? "outside" : "mixed";
      }
    }
    return "mixed";
  };
}
