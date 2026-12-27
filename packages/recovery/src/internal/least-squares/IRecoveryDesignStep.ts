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

  /** `(A^T A)^-1`, the covariance of the unknowns for residuals of standard deviation one. */
  covariance(): number[][];

  /** Variances of just the first unknowns, in original units. */
  variances(count: number): number[];
}
