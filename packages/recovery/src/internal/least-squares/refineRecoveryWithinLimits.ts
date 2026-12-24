import type { IRecoveryLeastSquaresFit } from "./IRecoveryLeastSquaresFit";
import type { IRecoveryLeastSquaresRules } from "./IRecoveryLeastSquaresRules";
import type { IRecoveryLimitedEvaluation } from "./IRecoveryLimitedEvaluation";
import type { IRecoveryLimitedOutcome } from "./IRecoveryLimitedOutcome";
import type { IRecoveryLimitedProblem } from "./IRecoveryLimitedProblem";
import { centerRecoveryBarrier } from "./centerRecoveryBarrier";

/**
 * Refine a state that never leaves its limits, by the barrier method.
 *
 * Each stage minimizes the objective plus `w` times the barrier. Its minimizer
 * lies at most `m w` above the constrained minimum for `m` limits of a convex
 * problem, since `w / -c` are feasible multipliers. The weight falls tenfold
 * until that gap no longer matters. The first step of a stage keeps the
 * curvature of the former weight, which are the multipliers known by then. It
 * lands next to the new minimizer, where the new curvature would overshoot the
 * limit.
 *
 * Boyd and Vandenberghe, Convex Optimization, section 11.3,
 * https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf
 *
 * @param initial A state strictly within every limit.
 * @param indifference Gap that never matters, in units of the objective. The
 *   relative tolerance of the cost applies above it.
 */
export function refineRecoveryWithinLimits<
  State,
  Evaluation extends IRecoveryLimitedEvaluation,
  Step,
  Interruption = never,
>(
  initial: State,
  problem: IRecoveryLimitedProblem<State, Evaluation, Step, Interruption>,
  indifference: number,
  maxIterations: number,
  rules: IRecoveryLeastSquaresRules,
): IRecoveryLimitedOutcome<State, Evaluation, Interruption> | null {
  const { limits } = problem;
  const start: Evaluation | null = problem.evaluate(initial, 0, 0);
  if (start === null) return null;
  let state: State = initial;
  let iterations: number = 0;
  let acceptedSteps: number = 0;
  let weight: number = limits > 0
    ? Math.max(start.objective, indifference) / limits
    : 0;
  let bend: number = weight;
  while (true) {
    const measured: Evaluation = problem.evaluate(state, weight, bend)!;
    const gap: number = limits * weight;
    const last: boolean = gap <=
      Math.max(indifference, rules.cost * measured.objective);
    const fit: IRecoveryLeastSquaresFit<State, Evaluation, Interruption> = centerRecoveryBarrier(
      state,
      measured,
      problem,
      weight,
      maxIterations - iterations,
      rules,
    );
    state = fit.state;
    iterations += fit.iterations;
    acceptedSteps += fit.acceptedSteps;
    const ended: boolean = fit.termination !== "gradient" &&
      fit.termination !== "step" &&
      fit.termination !== "cost";
    if (ended || last) return { ...fit, iterations, acceptedSteps, gap };
    bend = weight;
    weight /= 10;
  }
}
