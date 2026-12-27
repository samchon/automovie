import type { IAutoMovieRecoveryRegularizationUpdate } from "@automovie/interface";

import { updateRecoveryRegularization } from "../camera-sparse-fit/updateRecoveryRegularization";
import type { IRecoveryLeastSquaresFit } from "./IRecoveryLeastSquaresFit";
import type { IRecoveryLeastSquaresModel } from "./IRecoveryLeastSquaresModel";
import type { IRecoveryLeastSquaresProblem } from "./IRecoveryLeastSquaresProblem";
import type { IRecoveryLeastSquaresRules } from "./IRecoveryLeastSquaresRules";
import type { IRecoveryLeastSquaresStep } from "./IRecoveryLeastSquaresStep";

/**
 * Refine a state by the Levenberg-Marquardt method.
 *
 * A trial is accepted when its decrease reaches a share of the one the linear
 * model predicts. Success lowers the damping by the quality of the prediction.
 * Failure raises it by a factor that doubles with every failure in a row. A
 * trial whose residuals are undefined is a failure.
 *
 * The linearization is formed once for a state, however many dampings are
 * tried on it.
 *
 * @reference [Ceres Solver](https://github.com/ceres-solver/ceres-solver): the damping
 * of its trust region
 */
export function refineRecoveryLeastSquares<
  State,
  Evaluation extends { readonly cost: number },
  Step,
  Interruption = never,
  Model extends IRecoveryLeastSquaresModel<Step> = IRecoveryLeastSquaresModel<Step>,
>(
  initial: State,
  measured: Evaluation,
  problem: Omit<
    IRecoveryLeastSquaresProblem<State, Evaluation, Step, Interruption>,
    "factor"
  > & {
    readonly factor: (state: State, evaluation: Evaluation) => Model;
  },
  maxIterations: number,
  rules: IRecoveryLeastSquaresRules,
): IRecoveryLeastSquaresFit<State, Evaluation, Interruption, Model> {
  let state: State = initial;
  let evaluation: Evaluation = measured;
  let model: Model | null = null;
  let damping: number = rules.damping;
  let rejection: number = 2;
  let iterations: number = 0;
  let acceptedSteps: number = 0;
  let defined: boolean = true;
  function end(
    termination: IRecoveryLeastSquaresFit<State, Evaluation, Interruption, Model>["termination"],
    interruption: Interruption | null = null,
  ): IRecoveryLeastSquaresFit<State, Evaluation, Interruption, Model> {
    return {
      state,
      evaluation,
      model,
      termination,
      iterations,
      acceptedSteps,
      interruption,
    };
  }
  while (true) {
    const before: Interruption | undefined = problem.poll?.("model", state);
    if (before !== undefined) return end("interrupted", before);
    model ??= problem.factor(state, evaluation);
    // Detects overflow of the model's own gradient.
    if (model.gradient === Infinity) return end("nonfinite");
    if (model.gradient <= rules.gradient) return end("gradient");
    if (iterations >= maxIterations) return end("iteration-budget");
    const solved: IRecoveryLeastSquaresStep<Step> = model.solve(damping);
    // Detects overflow of the model's own damped solution.
    if (solved.length === Infinity) return end("nonfinite");
    // A short step after an undefined trial is short only by its damping.
    if (defined && solved.length <= rules.step) return end("step");
    const between: Interruption | undefined = problem.poll?.("trial", state);
    if (between !== undefined) return end("interrupted", between);
    iterations++;
    if (solved.predicted > 0) {
      const candidate: State | null = problem.move(state, solved.step);
      const next: Evaluation | null = candidate === null
        ? null
        : problem.evaluate(candidate);
      defined = next !== null;
      if (candidate !== null && next !== null) {
        const decrease: number = evaluation.cost - next.cost;
        const update: IAutoMovieRecoveryRegularizationUpdate =
          updateRecoveryRegularization(damping, decrease, solved.predicted);
        if (
          update.supported &&
          update.ratio !== null &&
          update.ratio > rules.acceptance
        ) {
          const settled: boolean = decrease <= rules.cost * evaluation.cost;
          state = candidate;
          evaluation = next;
          model = null;
          damping = Math.max(rules.minimumDamping, update.damping);
          rejection = 2;
          acceptedSteps++;
          if (settled) return end("cost");
          continue;
        }
      }
    }
    damping *= rejection;
    rejection *= 2;
    if (damping >= rules.maximumDamping) return end("stalled");
  }
}
