import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import type { IHumanQuadraticModelModel } from "./IHumanQuadraticModelModel";
import { prepareHumanQuadraticModel } from "./HumanQuadraticModel";
import { HUMAN_QUADRATIC_PROGRAM_TOLERANCE } from "./HUMAN_QUADRATIC_PROGRAM_TOLERANCE";

/*
 * Prepare one fixed numeric convexification for solves with other intervals.
 * The model snapshots P, q and all ordered row coefficients; changing them
 * requires a new model, while each solve receives its current row bounds.
 * Parameter problem: Convex banded data, unchanged while preparation
 * admits and snapshots it.
 * Returns: A model owning preparation, exact factors and reusable scratch.
 * For the same malformed data or scaling failures as
 * solve.
 */
export function humanQuadraticProgramPrepare(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
): IHumanQuadraticModelModel {
  return prepareHumanQuadraticModel(problem, HUMAN_QUADRATIC_PROGRAM_TOLERANCE);
}
