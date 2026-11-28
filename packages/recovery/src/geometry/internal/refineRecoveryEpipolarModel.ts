import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraPoseRefinement,
  IAutoMovieRecoveryCameraPoseSelection,
  IAutoMovieRecoveryCameraResidualsScore,
  IAutoMovieRecoveryEpipolarErrorsMeasurement,
  IAutoMovieRecoveryEpipolarModelRefinement,
} from "@automovie/interface";

import { measureRecoveryEpipolarErrors } from "./measureRecoveryEpipolarErrors";
import { refineRecoveryCameraPose } from "./refineRecoveryCameraPose";
import { scoreRecoveryCameraResiduals } from "./scoreRecoveryCameraResiduals";
import { selectRecoveryCameraPose } from "./selectRecoveryCameraPose";

/*
 * Refine a calibrated consensus candidate with at most three inlier refits.
 * Each fixed-subset optimizer must terminate, and the final inlier population
 * must stabilize within this declared refit budget. A changed subset never
 * inherits a previous local convergence claim.
 */
export function refineRecoveryEpipolarModel(
  matrix: readonly number[],
  initialScore: IAutoMovieRecoveryCameraResidualsScore.IResult,
  firstPoints: readonly (readonly [number, number])[],
  secondPoints: readonly (readonly [number, number])[],
  first: IAutoMovieRecoveryCameraChartCreation.IResult,
  second: IAutoMovieRecoveryCameraChartCreation.IResult,
  policy: IAutoMovieRecoveryCameraPairInput["policy"],
  budget: IAutoMovieRecoveryCameraPairInput["budget"],
): IAutoMovieRecoveryEpipolarModelRefinement.IResult {
  let score: IAutoMovieRecoveryCameraResidualsScore.IResult = initialScore;
  let fittedMatrix: number[] = matrix.slice();
  const initial: IAutoMovieRecoveryCameraPoseSelection.IResult =
    selectRecoveryCameraPose(
      matrix,
      score.indices.map(
        (at: number): readonly [number, number] => firstPoints[at]!,
      ),
      score.indices.map(
        (at: number): readonly [number, number] => secondPoints[at]!,
      ),
      first,
      second,
      policy.minimumDesignSingularRatio,
      budget.maxSingularSweeps,
    );
  let pose: IRefineRecoveryEpipolarModelPose = {
    rotation: initial.rotation,
    translation: initial.translation,
  };
  const fits: IAutoMovieRecoveryCameraPoseRefinement.IResult[] = [];
  for (let refit: number = 0; refit < 3; refit++) {
    if (score.indices.length < 8)
      return {
        matrix: fittedMatrix,
        score,
        fits,
        converged: false,
        refusal: "insufficient-refined-support",
      };
    const fit: IAutoMovieRecoveryCameraPoseRefinement.IResult =
      refineRecoveryCameraPose(
        pose,
        score.indices.map(
          (at: number): readonly [number, number] => firstPoints[at]!,
        ),
        score.indices.map(
          (at: number): readonly [number, number] => secondPoints[at]!,
        ),
        first,
        second,
        {
          lossScalePx: policy.refinementLossScalePx,
          minimumDesignRatio: policy.minimumDesignSingularRatio,
          maxIterations: budget.maxRefinementIterations,
          maxSweeps: budget.maxSingularSweeps,
        },
      );
    fits.push(fit);
    fittedMatrix = fit.fundamental;
    const errors: IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult =
      measureRecoveryEpipolarErrors(fittedMatrix, firstPoints, secondPoints);
    const next: IAutoMovieRecoveryCameraResidualsScore.IResult =
      scoreRecoveryCameraResiduals(
        errors.map(
          (error: (typeof errors)[number]): number | null =>
            error?.signedSampsonPx ?? null,
        ),
        policy.maximumSampsonErrorPx,
      );
    const unchanged: boolean =
      next.indices.length === score.indices.length &&
      next.indices.every(
        (value: number, at: number): boolean => value === score.indices[at],
      );
    score = next;
    if (!fit.converged)
      return {
        matrix: fittedMatrix,
        score,
        fits,
        converged: false,
        refusal: "optimizer-termination",
      };
    if (score.indices.length < 8)
      return {
        matrix: fittedMatrix,
        score,
        fits,
        converged: false,
        refusal: "insufficient-refined-support",
      };
    if (unchanged)
      return {
        matrix: fittedMatrix,
        score,
        fits,
        converged: true,
        refusal: null,
      };
    pose = { rotation: fit.rotation, translation: fit.translation };
  }
  return {
    matrix: fittedMatrix,
    score,
    fits,
    converged: false,
    refusal: "inlier-refit-budget",
  };
}

interface IRefineRecoveryEpipolarModelPose {
  rotation: number[];
  translation: [number, number, number];
}
