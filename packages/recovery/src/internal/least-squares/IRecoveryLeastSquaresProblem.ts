import type { IRecoveryLeastSquaresModel } from "./IRecoveryLeastSquaresModel";

/**
 * One nonlinear least-squares problem over states of any form.
 *
 * The cost of an evaluation is half the sum of the weighted squared residuals
 * whose rows the model linearizes.
 */
export interface IRecoveryLeastSquaresProblem<
  State,
  Evaluation extends { readonly cost: number },
  Step,
  Interruption = never,
> {
  /** Measure one state, or `null` where a residual is undefined. */
  readonly evaluate: (state: State) => Evaluation | null;

  /** Linearize the problem at a measured state. */
  readonly factor: (
    state: State,
    evaluation: Evaluation,
  ) => IRecoveryLeastSquaresModel<Step>;

  /** Move a state by one increment, or `null` where it leaves the numbers. */
  readonly move: (state: State, step: Step) => State | null;

  /** Interrupt at the last accepted state, before a linearization or a trial. */
  readonly poll?: (
    stage: "model" | "trial",
    state: State,
  ) => Interruption | undefined;
}
