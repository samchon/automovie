import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhotoSubjectFit } from "../../photo/IPhotoSubjectFit";
import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectOptions } from "../../photo/IPhotoSubjectOptions";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { refusePhotoInput } from "../photo-measure/refusePhotoInput";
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

/**
 * Fit the parameters of a model and the free cameras to all photos at once.
 *
 * What cannot be compared is left out and named. There is no fit only without a
 * photo or without a shape at the start.
 */
export function fitPhotoSubject(
  model: IPhotoSubjectModel,
  views: readonly IPhotoSubjectView[],
  options: IPhotoSubjectOptions,
): IAutoMovieResult<IPhotoSubjectFit, IAutoMovieRecoveryError.IAdmission, IPhotoSubjectFit | null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const admitted: IPhotoFitProblem | null = admitPhotoFit(
    model,
    views,
    options,
    errors,
  );
  if (admitted === null) return { success: false, value: null, errors };
  const start: IPhotoFitState = {
    values: admitted.model.parameters.map(
      ({ start: value }: IPhotoSubjectModel.IParameter): number => value,
    ),
    cameras: admitted.views.map(
      ({ camera }: IPhotoSubjectView): IPhotoSubjectView.ICamera => camera,
    ),
  };
  const shown: ReturnType<typeof admitPhotoShapes> = admitPhotoShapes(
    admitted,
    start.values,
    errors,
  );
  if (shown === null) return { success: false, value: null, errors };
  const { shapes } = shown;
  let problem: IPhotoFitProblem = shown.problem;
  let measured: IPhotoFitEvaluation | null = evaluatePhotoFit(
    problem,
    start,
    shapes,
  );
  if (measured === null) {
    // One photo whose camera does not see its marks leaves the others as they are.
    const { views: marked } = problem;
    function alone(kept: number): IPhotoFitProblem {
      return {
        ...problem,
        lengths: [],
        prior: [],
        views: marked.map(
          (view: IPhotoSubjectView, i: number): IPhotoSubjectView => (i === kept
            ? view
            : { camera: view.camera }),
        ),
      };
    }
    problem = {
      ...problem,
      views: marked.map((
        view: IPhotoSubjectView,
        i: number,
      ): IPhotoSubjectView => {
        if (evaluatePhotoFit(alone(i), start, shapes) !== null) return view;
        errors.push(refusePhotoInput(`$input.views[${i}].camera`, view.camera, "a camera that sees the start shape",
          "Move the camera or the start values so that the marks lie in front of it."));
        return { camera: view.camera };
      }),
    };
    measured = evaluatePhotoFit(problem, start, shapes);
  }
  if (measured === null) {
    errors.push(
      refusePhotoInput(
        "$input.model.parameters",
        start.values,
        "start values with a finite shape",
        "Start from another shape.",
      ),
    );
    return { success: false, value: null, errors };
  }
  const compared: IPhotoFitProblem = problem;
  const fit: IRecoveryLeastSquaresFit<IPhotoFitState, IPhotoFitEvaluation> = refineRecoveryLeastSquares(
    start,
    measured,
    {
      evaluate: (state: IPhotoFitState): IPhotoFitEvaluation | null =>
        evaluatePhotoFit(compared, state),
      factor: (
        state: IPhotoFitState,
        evaluation: IPhotoFitEvaluation,
      ): IPhotoFitDesign =>
        factorPhotoFit(compared, state, evaluation),
      move: (state: IPhotoFitState, step: number[]): IPhotoFitState =>
        movePhotoFit(compared.model.parameters, state, step),
    },
    compared.iterations ?? MAX_ITERATIONS,
    RECOVERY_LEAST_SQUARES_RULES,
  );
  const { state, evaluation, termination, iterations } = fit;
  const value: IPhotoSubjectFit = {
    values: [...state.values],
    parameters: describePhotoFit(
      compared.model.parameters,
      state.values,
      factorPhotoFit(compared, state, evaluation),
    ),
    cameras: [...state.cameras],
    residuals: listPhotoFitResiduals(compared, evaluation),
    converged: termination === "gradient" || termination === "step" || termination === "cost",
    iterations,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/**
 * `max_num_iterations` of Ceres Solver.
 *
 * https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/include/ceres/solver.h
 *
 * @reference [Ceres Solver](https://github.com/ceres-solver/ceres-solver): the number
 * of rounds
 */
const MAX_ITERATIONS: number = 50;
