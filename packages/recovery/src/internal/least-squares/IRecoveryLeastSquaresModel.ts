import type { IRecoveryLeastSquaresStep } from "./IRecoveryLeastSquaresStep";

/** Linearization at one state, solved for any number of dampings. */
export interface IRecoveryLeastSquaresModel<Step> {
  /**
   * Largest component of the column-normalized gradient, in residual units.
   *
   * @minimum 0
   */
  readonly gradient: number;

  /** Solve the same linearization for a positive damping. */
  readonly solve: (damping: number) => IRecoveryLeastSquaresStep<Step>;
}
