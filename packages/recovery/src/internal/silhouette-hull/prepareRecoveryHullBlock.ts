import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieRecoveryHullView } from "../contracts";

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
    // Each row is monotone in each coordinate. Evaluate its extrema in
    // the same arithmetic order as readRecoveryCoverage, then divide
    // outward using the sign of the numerator and positive depth.
    function bound(start: number, upper: boolean): number {
      const a: number = projection[start]!;
      const b: number = projection[start + 1]!;
      return (
        a * ((a >= 0) === upper ? to[0] : from[0]) +
        b * ((b >= 0) === upper ? to[1] : from[1]) +
        projection[start + 2]! * from[2] +
        projection[start + 3]!
      );
    }
    const far: number = bound(8, true);
    if (far <= 0) return "unseen";
    const near: number = bound(8, false);
    // Require positive near depth and finite far depth (overflowing or NaN bounds fail positive acceptance).
    if (near > 0 && far < Infinity) {
      function project(start: number, upper: boolean): number {
        const value: number = bound(start, upper);
        return value / ((value >= 0) === upper ? near : far);
      }
      const u0: number = project(0, false);
      const u1: number = project(0, true);
      if (u1 < 0 || u0 > width) return "unseen";
      const v0: number = project(4, false);
      const v1: number = project(4, true);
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
