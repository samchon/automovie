/**
 * Precomputed float64 thin-QR Gram factor `R` (`R^T R = B^T B`) turning
 * `O(3VD)` vertex-space L2 comparisons into exact `O(D^2)` parameter-space
 * evaluations (`||R (a - b)||_2 = ||B (a - b)||_2`).
 *
 * @reference [GNM](https://github.com/google/GNM): the metric of a basis,
 * `gnm/shape/gnm_utils.py:329-378` at 786bc242b0c3 (Apache-2.0), here upgraded to
 * float64 thin Householder QR
 */
export interface IRecoveryShapeMetric {
  /** Number of shape basis columns `D`. */
  readonly cols: number;
  /** Row-major upper-triangular `D x D` Gram factor `R`. */
  readonly factor: Float64Array;
  /** Compute `||R * delta||_2 = ||B * delta||_2` in `O(D^2)` float64 arithmetic. */
  norm(delta: ArrayLike<number>): number;
  /** Compute `||R * (a - b)||_2 = ||B * (a - b)||_2` in `O(D^2)` float64 arithmetic. */
  distance(a: ArrayLike<number>, b: ArrayLike<number>): number;
}
