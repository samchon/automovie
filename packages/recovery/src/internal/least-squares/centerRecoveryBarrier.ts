import type { IRecoveryLeastSquaresFit } from "./IRecoveryLeastSquaresFit";
import type { IRecoveryLeastSquaresModel } from "./IRecoveryLeastSquaresModel";
import type { IRecoveryLeastSquaresRules } from "./IRecoveryLeastSquaresRules";
import type { IRecoveryLimitedProblem } from "./IRecoveryLimitedProblem";
import { concludeRecoveryModel } from "./concludeRecoveryModel";
import { refineRecoveryLeastSquares } from "./refineRecoveryLeastSquares";

/**
 * Minimize the objective and its barrier for one weight.
 *
 * The end is measured by the gain the model still predicts. A hundredth of the
 * weight moves the slack of a limit by about a tenth of itself, which the next
 * stage repairs. The change of the cost cannot tell, because the objective may
 * outweigh the barrier by far.
 *
 * @param measured The start, with the curvature of its barrier.
 */
export function centerRecoveryBarrier<State, Evaluation extends { readonly cost: number }, Step, Interruption = never>(
  state: State,
  measured: Evaluation,
  problem: IRecoveryLimitedProblem<State, Evaluation, Step, Interruption>,
  weight: number,
  maxIterations: number,
  rules: IRecoveryLeastSquaresRules,
): IRecoveryLeastSquaresFit<State, Evaluation, Interruption> {
  return refineRecoveryLeastSquares(
    state,
    measured,
    {
      ...problem,
      evaluate: (trial: State): Evaluation | null =>
        problem.evaluate(trial, weight, weight),
      factor: (
        at: State,
        evaluation: Evaluation,
      ): IRecoveryLeastSquaresModel<Step> => {
        const model: IRecoveryLeastSquaresModel<Step> = problem.factor(
          at,
          evaluation,
        );
        return weight > 0
          ? concludeRecoveryModel(model, rules.damping, weight / 100)
          : model;
      },
    },
    maxIterations,
    weight > 0 ? { ...rules, cost: 0 } : rules,
  );
}
