import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraResidualsScore,
  IAutoMovieRecoveryEpipolarConsensusFitting,
  IAutoMovieRecoveryEpipolarModelRefinement,
  IAutoMovieRecoveryError,
} from "../contracts";

import {
  requiredRecoveryCameraTrials,
} from "../image-calibration/requiredRecoveryCameraTrials";
import {
  sampleRecoveryCameraIndices,
} from "../image-calibration/sampleRecoveryCameraIndices";
import type { IRecoveryLeastSquaresRules } from "../least-squares/IRecoveryLeastSquaresRules";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { createRecoveryPixelRay } from "./createRecoveryPixelRay";
import { excelsRecoveryResiduals } from "./excelsRecoveryResiduals";
import { refineRecoveryEpipolarModel } from "./refineRecoveryEpipolarModel";
import { ruleRecoveryHypothesis } from "./ruleRecoveryHypothesis";
import { scoreRecoveryEpipolarMatrix } from "./scoreRecoveryEpipolarMatrix";
import { solveRecoveryFivePointEssential } from "./solveRecoveryFivePointEssential";

/**
 * Fit calibrated epipolar support to tentative pixel pairs.
 *
 * Every draw takes five pairs, the fewest that fix a calibrated relative pose,
 * and keeps the one of their matrices that explains the whole population best.
 * Points on a plane serve as well as others. A model that beats the best so far
 * is refined on its support, within the limit of the budget.
 */
export function fitRecoveryEpipolarConsensus(
  firstPoints: readonly (readonly [number, number])[],
  secondPoints: readonly (readonly [number, number])[],
  first: IAutoMovieRecoveryCameraChartCreation.IResult,
  second: IAutoMovieRecoveryCameraChartCreation.IResult,
  policy: IAutoMovieRecoveryCameraPairInput["policy"],
  budget: IAutoMovieRecoveryCameraPairInput["budget"],
  checkpoint: (
    completed: number,
    total: number,
  ) => AutoMovieRecoveryBudgetCallback.ICheckpointStatus,
  trialRules: typeof ruleRecoveryHypothesis = ruleRecoveryHypothesis,
): IAutoMovieResult<IAutoMovieRecoveryEpipolarConsensusFitting.IResult, IAutoMovieRecoveryError.ICancelled, null> {
  if (firstPoints.length !== secondPoints.length)
    throw new Error("camera-design: paired points required");
  if (firstPoints.length < SAMPLE_SIZE)
    throw new RecoverySolverRefusal(
      "missingEvidence",
      "camera-design: at least five tentative pairs required",
    );
  const firstRays: AutoMovieVector3Tuple[] = firstPoints.map(
    (pixel: readonly [number, number]): AutoMovieVector3Tuple =>
      createRecoveryPixelRay(first.inverse, pixel),
  );
  const secondRays: AutoMovieVector3Tuple[] = secondPoints.map(
    (pixel: readonly [number, number]): AutoMovieVector3Tuple =>
      createRecoveryPixelRay(second.inverse, pixel),
  );
  const { multiply, transpose } = AutoMovieGeometryMatrix3;
  const back: number[] = transpose(second.inverse);
  let best: IModel | null = null;
  let trials: number = 0,
    numericalRefusals: number = 0,
    localRefinements: number = 0,
    localRefinementRefusals: number = 0,
    finalReestimations: number = 0,
    required: number = Infinity;
  let finalRefinement: IAutoMovieRecoveryEpipolarModelRefinement.IResult | null = null;

  function refine(
    model: IModel,
    rules: IRecoveryLeastSquaresRules,
  ): IAutoMovieRecoveryEpipolarModelRefinement.IResult | null {
    try {
      return refineRecoveryEpipolarModel(
        model.matrix,
        model.score,
        firstPoints,
        secondPoints,
        first,
        second,
        policy,
        budget,
        rules,
      );
    } catch (error: unknown) {
      if (readRecoverySolverRefusal(error) === null) throw error;
      return null;
    }
  }
  function draw(): IModel | null {
    // ASCII FUND gives this model a reproducible domain distinct from HOMO.
    const sample: number[] = sampleRecoveryCameraIndices(
      firstPoints.length,
      SAMPLE_SIZE,
      policy.samplingSeed,
      0x46554e44,
      trials++,
    );
    let drawn: IModel | null = null;
    try {
      const essentials: number[][] = solveRecoveryFivePointEssential(
        sample.map((at: number): AutoMovieVector3Tuple => firstRays[at]!),
        sample.map((at: number): AutoMovieVector3Tuple => secondRays[at]!),
        budget.maxSingularSweeps,
      );
      for (const essential of essentials) {
        const pixel: number[] = multiply(
          back,
          multiply(essential, first.inverse),
        );
        let norm: number = 0;
        for (const value of pixel)
          norm =
          AutoMovieGeometryMath.hypot(norm, value);
        const matrix: number[] = pixel.map(
          (value: number): number => value / norm,
        );
        const score: IAutoMovieRecoveryCameraResidualsScore.IResult = scoreRecoveryEpipolarMatrix(
          matrix,
          firstPoints,
          secondPoints,
          policy.maximumSampsonErrorPx,
        );
        if (drawn === null || excelsRecoveryResiduals(score, drawn.score))
          drawn = { matrix, score };
      }
    } catch (error: unknown) {
      if (readRecoverySolverRefusal(error) === null) throw error;
    }
    return drawn;
  }
  function countTrials(support: number): number {
    return requiredRecoveryCameraTrials(
      firstPoints.length,
      support,
      SAMPLE_SIZE,
      policy.samplingConfidence,
    );
  }

  while (trials < budget.maxRansacTrials) {
    while (
      trials < budget.maxRansacTrials &&
      (trials < budget.minimumRansacTrials || trials < required)
    ) {
      const polled: ReturnType<typeof checkpoint> = checkpoint(
        trials,
        budget.maxRansacTrials,
      );
      if (polled?.success === false) return polled;
      let candidate: IModel | null = draw();
      if (candidate === null) {
        numericalRefusals++;
        continue;
      }
      if (
        best !== null &&
        !excelsRecoveryResiduals(candidate.score, best.score)
      )
        continue;
      if (
        candidate.score.indices.length > SAMPLE_SIZE &&
        localRefinements < budget.maxLocalRefinements
      ) {
        localRefinements++;
        const hypothesis: IRecoveryLeastSquaresRules = trialRules(
          policy.maximumSampsonErrorPx,
          candidate.score.indices.length,
          firstPoints.length,
          best?.score.indices.length,
        );
        let refined: IAutoMovieRecoveryEpipolarModelRefinement.IResult | null = refine(
          candidate,
          hypothesis,
        );
        if (
          hypothesis !== RECOVERY_LEAST_SQUARES_RULES &&
          refined?.fits.some(({ termination }) => termination === "step") &&
          (!refined.converged ||
            refined.score.indices.length <= candidate.score.indices.length)
        ) refined = refine(candidate, RECOVERY_LEAST_SQUARES_RULES);
        // Subset stability belongs to final qualification, not hypothesis
        // discovery. A spent continuous optimizer still cannot compete.
        if (
          refined !== null &&
          (refined.converged || refined.refusal === "support-cycle") &&
          excelsRecoveryResiduals(refined.score, candidate.score)
        )
          candidate = refined;
        if (!refined?.converged) localRefinementRefusals++;
      }
      best = { matrix: candidate.matrix, score: candidate.score };
      required = countTrials(best.score.indices.length);
    }
    if (best === null || best.score.indices.length <= SAMPLE_SIZE) break;
    const polled: ReturnType<typeof checkpoint> = checkpoint(
      trials,
      budget.maxRansacTrials,
    );
    if (polled?.success === false) return polled;
    finalReestimations++;
    finalRefinement = refine(best, RECOVERY_LEAST_SQUARES_RULES);
    if (finalRefinement === null) {
      localRefinementRefusals++;
      break;
    }
    best = { matrix: finalRefinement.matrix, score: finalRefinement.score };
    required = countTrials(best.score.indices.length);
    if (
      !finalRefinement.converged ||
      trials >= Math.max(budget.minimumRansacTrials, required)
    )
      break;
  }
  const polled: ReturnType<typeof checkpoint> = checkpoint(
    trials,
    budget.maxRansacTrials,
  );
  if (polled?.success === false) return polled;
  const value: IAutoMovieRecoveryEpipolarConsensusFitting.IResult = {
    matrix: best?.matrix ?? null,
    score: best?.score ?? { indices: [], medianPx: null, p90Px: null },
    trials,
    requiredTrialsAtFinalSupport: required !== Infinity ? required : null,
    conditionalTrialTargetMet:
      trials >= required && trials >= budget.minimumRansacTrials,
    numericalRefusals,
    localRefinements,
    localRefinementRefusals,
    finalReestimations,
    finalRefinement,
  };
  return { success: true, value };
}

/** Five pairs fix the three turns and the direction of the baseline. */
const SAMPLE_SIZE: number = 5;

interface IModel {
  readonly matrix: number[];
  readonly score: IAutoMovieRecoveryCameraResidualsScore.IResult;
}
