import type { IRecoveryLeastSquaresProblem } from "./IRecoveryLeastSquaresProblem";

/**
 * A least-squares problem whose state must stay within limits.
 *
 * Each limit is a value `c` that must stay below zero. The barrier is the sum
 * of `-log(-c)`.
 */
export interface IRecoveryLimitedProblem<
  State,
  Evaluation extends { readonly cost: number },
  Step,
  Interruption = never,
> extends Omit<IRecoveryLeastSquaresProblem<State, Evaluation, Step, Interruption>, "evaluate"> {
  /**
   * Measure a state under a weight of the barrier, or `null` outside a limit.
   *
   * The rows of the evaluation take the slope of the barrier with `weight` and
   * its curvature with `bend`.
   */
  readonly evaluate: (
    state: State,
    weight: number,
    bend: number,
  ) => Evaluation | null;

  /**
   * Number of limits.
   *
   * @minimum 0
   */
  readonly limits: number;
}
