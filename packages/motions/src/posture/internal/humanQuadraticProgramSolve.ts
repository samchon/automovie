import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import { HumanQuadraticSolve } from "./HumanQuadraticSolve";
import { HUMAN_QUADRATIC_PROGRAM_TOLERANCE } from "./HUMAN_QUADRATIC_PROGRAM_TOLERANCE";
import { humanQuadraticPreparationScaled } from "./humanQuadraticPreparationScaled";

/*
 * The minimiser.
 * Parameter problem: The problem; its numeric storage remains unchanged during
 * this synchronous solve.
 * Parameter warm: The iterates of a solve of the same rows; zero when absent.
 * Parameter duals: Each row's multiplier from a solve of other rows that linearise
 * the same constraints (`humanQuadraticProgramMultipliers`), read when `warm` is
 * absent.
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
  return HumanQuadraticSolve(
    problem.rows,
    humanQuadraticPreparationScaled(problem).scaled,
    HUMAN_QUADRATIC_PROGRAM_TOLERANCE,
    warm,
    duals,
  );
}
