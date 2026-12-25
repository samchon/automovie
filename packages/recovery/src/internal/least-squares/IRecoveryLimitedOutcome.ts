import type { IRecoveryLeastSquaresFit } from "./IRecoveryLeastSquaresFit";

/** End of a refinement within limits. */
export interface IRecoveryLimitedOutcome<
  State,
  Evaluation,
  Interruption = never,
> extends IRecoveryLeastSquaresFit<State, Evaluation, Interruption> {
  /**
   * How far the objective can lie above its minimum within the limits, for a
   * problem that is convex near the result.
   *
   * @minimum 0
   */
  readonly gap: number;
}
