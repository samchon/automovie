import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { IRecoveryShapeMetric } from "./IRecoveryShapeMetric";

/**
 * Prepare a float64 thin-QR Gram factor `R` (`R^T R = B^T B`) for exact
 * `O(D^2)` vertex-equivalent parameter-space L2 distance and regularization.
 *
 * @reference [GNM](https://github.com/google/GNM): the metric of a basis,
 * `gnm/shape/gnm_utils.py:329-378` at 786bc242b0c3 (Apache-2.0), here upgraded from
 * float32 `sqrtm(B^T B)` to float64 thin Householder QR via `@automovie/geometry`
 */
export function prepareRecoveryShapeMetric(
  basis: Float64Array,
  rows: number,
  cols: number,
): IRecoveryShapeMetric {
  const factor: Float64Array =
    AutoMovieGeometryDenseLinearAlgebraOperations.prepareBasisGramFactor(
      basis,
      rows,
      cols,
    );

  function norm(delta: ArrayLike<number>): number {
    if (delta.length !== cols)
      throw new RangeError(
        `Shape parameter vector length (${delta.length}) must match basis columns (${cols}).`,
      );
    let sumSq: number = 0;
    for (let i: number = 0; i < cols; ++i) {
      let acc: number = 0;
      const rowOff: number = i * cols;
      for (let j: number = i; j < cols; ++j)
        acc += factor[rowOff +
        j]! * delta[j]!;
      sumSq += acc * acc;
    }
    return Math.sqrt(sumSq);
  }

  function distance(a: ArrayLike<number>, b: ArrayLike<number>): number {
    if (a.length !== cols || b.length !== cols)
      throw new RangeError(
        `Shape parameter vector lengths (${a.length}, ${b.length}) must match basis columns (${cols}).`,
      );
    let sumSq: number = 0;
    for (let i: number = 0; i < cols; ++i) {
      let acc: number = 0;
      const rowOff: number = i * cols;
      for (let j: number = i; j < cols; ++j)
        acc += factor[rowOff + j]! * (a[j]! - b[j]!);
      sumSq += acc * acc;
    }
    return Math.sqrt(sumSq);
  }

  return { cols, factor, norm, distance };
}
