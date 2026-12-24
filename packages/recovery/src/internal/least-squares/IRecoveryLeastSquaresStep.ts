/** Damped solution of one linearized least-squares problem. */
export interface IRecoveryLeastSquaresStep<Step> {
  /** Increment in the caller's own coordinates. */
  readonly step: Step;

  /**
   * Length of the increment in column-normalized coordinates, in residual units.
   *
   * @minimum 0
   */
  readonly length: number;

  /** Decrease of the cost in the undamped linear model. */
  readonly predicted: number;
}
