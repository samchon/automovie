/**
 * Damping and stopping rules of one least-squares refinement.
 *
 * Every measure is taken in column-normalized coordinates, where a step and a
 * gradient have the unit of the residuals. The rules therefore hold for any
 * unit of the unknowns.
 */
export interface IRecoveryLeastSquaresRules {
  /**
   * Damping of the first trial.
   *
   * @exclusiveMinimum 0
   */
  readonly damping: number;

  /** Smallest actual decrease over the predicted one that accepts a trial. */
  readonly acceptance: number;

  /**
   * Smallest damping a success may leave.
   *
   * @exclusiveMinimum 0
   */
  readonly minimumDamping: number;

  /** Damping at which repeated failures end the refinement. */
  readonly maximumDamping: number;

  /**
   * Largest gradient component of a stationary state, in residual units.
   *
   * @minimum 0
   */
  readonly gradient: number;

  /**
   * Largest length of a step that no longer moves the state, in residual units.
   *
   * @minimum 0
   */
  readonly step: number;

  /**
   * Largest relative decrease of an accepted step that ends the refinement.
   *
   * @minimum 0
   */
  readonly cost: number;
}
