import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraPoseRefinement,
  IAutoMovieRecoveryCameraPoseSelection,
  IAutoMovieRecoveryCameraResidualsScore,
  IAutoMovieRecoveryEpipolarModelRefinement,
} from "@automovie/interface";

import type { IRecoveryLeastSquaresRules } from "../least-squares/IRecoveryLeastSquaresRules";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { refineRecoveryCameraPose } from "./refineRecoveryCameraPose";
import { scoreRecoveryEpipolarMatrix } from "./scoreRecoveryEpipolarMatrix";
import { selectRecoveryCameraPose } from "./selectRecoveryCameraPose";

/**
 * Refine a calibrated epipolar candidate under its pixel support policy.
 *
 * The pose is refitted on its own support until the support stays or an earlier
 * one returns. Five pairs are the fewest that fix the five unknowns.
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
  rules: IRecoveryLeastSquaresRules = RECOVERY_LEAST_SQUARES_RULES,
): IAutoMovieRecoveryEpipolarModelRefinement.IResult {
  let score: IAutoMovieRecoveryCameraResidualsScore.IResult = initialScore;
  let fittedMatrix: number[] = matrix.slice();
  const fits: IAutoMovieRecoveryCameraPoseRefinement.IResult[] = [];
  function end(
    refusal: IAutoMovieRecoveryEpipolarModelRefinement.IResult["refusal"],
  ): IAutoMovieRecoveryEpipolarModelRefinement.IResult {
    return {
      matrix: fittedMatrix,
      score,
      fits,
      converged: refusal === null,
      refusal,
    };
  }
  function pick(
    points: readonly (readonly [number, number])[],
  ): (readonly [number, number])[] {
    return score.indices.map(
      (at: number): readonly [number, number] => points[at]!,
    );
  }
  if (score.indices.length < UNKNOWNS)
    return end("insufficient-refined-support");
  const initial: IAutoMovieRecoveryCameraPoseSelection.IResult = selectRecoveryCameraPose(
    matrix,
    pick(firstPoints),
    pick(secondPoints),
    first,
    second,
    policy.minimumDesignSingularRatio,
    budget.maxSingularSweeps,
  );
  let pose: IAutoMovieRecoveryCameraPoseRefinement.IInitial = {
    rotation: initial.rotation,
    translation: initial.translation,
  };
  const seen: Set<string> = new Set();
  for (
    let support: string = score.indices.join();
    !seen.has(support);
    support = score.indices.join()
  ) {
    seen.add(support);
    const fit: IAutoMovieRecoveryCameraPoseRefinement.IResult = refineRecoveryCameraPose(
      pose,
      pick(firstPoints),
      pick(secondPoints),
      first,
      second,
      {
        lossScalePx: policy.refinementLossScalePx,
        minimumDesignRatio: policy.minimumDesignSingularRatio,
        maxIterations: budget.maxRefinementIterations,
        maxSweeps: budget.maxSingularSweeps,
      },
      rules,
    );
    fits.push(fit);
    fittedMatrix = fit.fundamental;
    score =
      scoreRecoveryEpipolarMatrix(fittedMatrix, firstPoints, secondPoints, policy.maximumSampsonErrorPx);
    if (!fit.converged) return end("optimizer-termination");
    if (score.indices.length < UNKNOWNS)
      return end("insufficient-refined-support");
    if (score.indices.join() === support) return end(null);
    pose = { rotation: fit.rotation, translation: fit.translation };
  }
  return end("support-cycle");
}

/** Three turns and the direction of the baseline. */
const UNKNOWNS: number = 5;
