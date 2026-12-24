import type { IRecoveryPhotoBoardState } from "./IRecoveryPhotoBoardState";

/** Refined calibration with statistics from its final undamped evaluation. */
export interface IRecoveryPhotoBoardSolution extends IRecoveryPhotoBoardState {
  /**
   * Largest normalized ray radius over retained anchors.
   *
   * @minimum 0
   */
  readonly radius: number;

  /**
   * Largest unweighted anchor error in pixels.
   *
   * @minimum 0
   */
  readonly maximumErrorPx: number;

  /**
   * Smallest singular value of the last normalized design over the largest.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly designRatio: number;

  /**
   * Standard deviation of every lens column from the weighted residuals. Null
   * when the corners give no more numbers than there are unknowns or when the
   * search stopped before its least error.
   */
  readonly deviations: readonly number[] | null;
}
