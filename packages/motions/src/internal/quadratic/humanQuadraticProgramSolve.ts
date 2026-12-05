import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { HUMAN_QUADRATIC_PROGRAM_TOLERANCE } from "./HUMAN_QUADRATIC_PROGRAM_TOLERANCE";
import { humanQuadraticPreparationScaled } from "./humanQuadraticPreparationScaled";
import { prepareHumanQuadraticSolve } from "./prepareHumanQuadraticSolve";

/**
 * Solve a quadratic program for its unscaled iterates and status.
 *
 * `problem`'s numeric storage stays unchanged through this synchronous solve.
 * `warm` holds iterates of a solve of the same rows, zero when absent.
 * Without `warm`, `duals` gives multipliers of other rows linearising the same
 * constraints, aligned with these rows. `x` is a minimiser only when solved or
 * polished. Refuses what `humanQuadraticPreparationScaled` refuses and a warm
 * start of other dimensions.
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
