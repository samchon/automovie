import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { HUMAN_QUADRATIC_PROGRAM_TOLERANCE } from "./HUMAN_QUADRATIC_PROGRAM_TOLERANCE";
import { humanQuadraticPreparationScaled } from "./humanQuadraticPreparationScaled";
import { prepareHumanQuadraticSolve } from "./prepareHumanQuadraticSolve";

/*
 * The minimiser.
 * Parameter problem: The problem; its numeric storage remains unchanged during
 * this synchronous solve.
 * Parameter warm: The iterates of a solve of the same rows; zero when absent.
 * Parameter duals: The multipliers from a solve of other rows that linearise
 * the same constraints, already aligned with these rows. They are read when
 * `warm` is absent.
 * Returns: The unscaled iterates and termination status; `x` is a minimiser
 * only when solved or polished.
 * For malformed or nonfinite input, noninvertible
 * scaling, or nonfinite numerical results.
 */
export function humanQuadraticProgramSolve(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  warm?: IAutoMovieMotionHumanQuadraticProgram.IState,
  duals?: readonly (number | undefined)[],
): IAutoMovieMotionHumanQuadraticProgram.IState {
  const { scaled } = humanQuadraticPreparationScaled(problem);
  const solve: ReturnType<typeof prepareHumanQuadraticSolve> =
    prepareHumanQuadraticSolve(scaled, HUMAN_QUADRATIC_PROGRAM_TOLERANCE);
  return solve(problem.rows, scaled, warm, duals).state;
}
