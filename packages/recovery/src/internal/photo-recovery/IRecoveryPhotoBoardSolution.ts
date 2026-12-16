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
}
