import type { IRecoveryLeastSquaresModel } from "./IRecoveryLeastSquaresModel";

/** Dense linearization and the family of its damped solutions. */
export interface IRecoveryDesignStep extends IRecoveryLeastSquaresModel<number[]> {
  /**
   * Smallest singular value of the normalized design over the largest.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly designRatio: number;

  /** Standard deviation of every unknown for residuals of standard deviation one. */
  readonly unitDeviations: readonly number[];
}
