import type { IAutoMovieRecoveryError, IAutoMovieResult } from "@automovie/interface";

import type { IPhotoSubjectFit } from "../../photo/IPhotoSubjectFit";
import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectOptions } from "../../photo/IPhotoSubjectOptions";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { refuseRecoveryHumanPhoto } from "../human-photo/refuseRecoveryHumanPhoto";
import type { IRecoveryLeastSquaresFit } from "../least-squares/IRecoveryLeastSquaresFit";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { refineRecoveryLeastSquares } from "../least-squares/refineRecoveryLeastSquares";
import type { IPhotoFitDesign } from "./IPhotoFitDesign";
import type { IPhotoFitEvaluation } from "./IPhotoFitEvaluation";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import type { IPhotoFitState } from "./IPhotoFitState";
import { admitPhotoFit } from "./admitPhotoFit";
import { admitPhotoShapes } from "./admitPhotoShapes";
import { describePhotoFit } from "./describePhotoFit";
import { evaluatePhotoFit } from "./evaluatePhotoFit";
import { factorPhotoFit } from "./factorPhotoFit";
import { listPhotoFitResiduals } from "./listPhotoFitResiduals";
import { movePhotoFit } from "./movePhotoFit";

/** Fit the parameters of a model and the free cameras to all photos at once. */
export function fitPhotoSubject(
  model: IPhotoSubjectModel,
  views: readonly IPhotoSubjectView[],
  options: IPhotoSubjectOptions,
): IAutoMovieResult<IPhotoSubjectFit, IAutoMovieRecoveryError.IAdmission, null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const problem: IPhotoFitProblem = admitPhotoFit(model, views, options, errors);
  if (errors.length > 0) return { success: false, value: null, errors };
  const start: IPhotoFitState = {
    values: model.parameters.map(({ start: value }: IPhotoSubjectModel.IParameter): number => value),
    cameras: views.map(({ camera }: IPhotoSubjectView): IPhotoSubjectView.ICamera => camera),
  };
  const shapes: IPhotoSubjectModel.IShape[] = admitPhotoShapes(problem, start.values, errors);
  if (errors.length > 0) return { success: false, value: null, errors };
  const measured: IPhotoFitEvaluation | null = evaluatePhotoFit(problem, start, shapes);
  if (measured === null)
    return {
      success: false, value: null,
      errors: [refuseRecoveryHumanPhoto("$input.views", views.length, "cameras that see the start shape",
        "Move the cameras or the start values so that the subject lies in front of every camera.")],
    };
  const fit: IRecoveryLeastSquaresFit<IPhotoFitState, IPhotoFitEvaluation> = refineRecoveryLeastSquares(
    start,
    measured,
    {
      evaluate: (state: IPhotoFitState): IPhotoFitEvaluation | null => evaluatePhotoFit(problem, state),
      factor: (state: IPhotoFitState, evaluation: IPhotoFitEvaluation): IPhotoFitDesign => factorPhotoFit(problem, state, evaluation),
      move: (state: IPhotoFitState, step: number[]): IPhotoFitState => movePhotoFit(model.parameters, state, step),
    },
    options.maxIterations ?? MAX_ITERATIONS,
    RECOVERY_LEAST_SQUARES_RULES,
  );
  const { state, evaluation, termination, iterations } = fit;
  return {
    success: true,
    value: {
      values: [...state.values],
      parameters: describePhotoFit(model.parameters, state.values, factorPhotoFit(problem, state, evaluation)),
      cameras: [...state.cameras],
      residuals: listPhotoFitResiduals(problem, evaluation),
      converged: termination === "gradient" || termination === "step" || termination === "cost",
      iterations,
    },
  };
}

/**
 * `max_num_iterations` of Ceres Solver.
 *
 * https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/include/ceres/solver.h
 */
const MAX_ITERATIONS: number = 50;
