import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairAlternative,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraRelativePose,
  IAutoMovieRecoveryCameraResidualsScore,
  IAutoMovieRecoveryEpipolarConsensusFitting,
  IAutoMovieRecoveryEpipolarModelRefinement,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHomographyConsensusFitting,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageFeaturesMatching,
} from "../contracts";

import { createRecoveryPoseModel } from "../camera-calibration/createRecoveryPoseModel";
import { countRecoveryTurnedPairs } from "../camera-pose-estimation/countRecoveryTurnedPairs";
import { excelsRecoveryResiduals } from "../camera-pose-estimation/excelsRecoveryResiduals";
import {
  fitRecoveryEpipolarConsensus,
} from "../camera-pose-estimation/fitRecoveryEpipolarConsensus";
import {
  fitRecoveryHomographyConsensus,
} from "../camera-pose-estimation/fitRecoveryHomographyConsensus";
import { refineRecoveryEpipolarModel } from "../camera-pose-estimation/refineRecoveryEpipolarModel";
import { scoreRecoveryEpipolarMatrix } from "../camera-pose-estimation/scoreRecoveryEpipolarMatrix";
import { solveRecoveryPlanarMotions } from "../camera-pose-estimation/solveRecoveryPlanarMotions";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { recoveryNorm } from "../least-squares/recoveryNorm";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import type { IRecoveryCameraMotionMeasurement } from "./IRecoveryCameraMotionMeasurement";
import { measureRecoveryCameraMotion } from "./measureRecoveryCameraMotion";

/**
 * Qualify the relative pose of two admitted calibrated views from their
 * tentative correspondences.
 *
 * Pairs on one plane allow two motions, which are both followed. The one that
 * explains the pairs best is the pose, and the other is an alternative if it
 * qualifies too. A pose that misses a check is returned with the names of the
 * checks. Pairs that a rotation alone explains have no pose, because nothing in
 * them measures a baseline.
 */
export function createRecoveryCameraEstimate(
  input: IAutoMovieRecoveryCameraPairInput,
  features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
  matches: IAutoMovieRecoveryImageFeaturesMatching.IResult,
  charts: [
    IAutoMovieRecoveryCameraChartCreation.IResult,
    IAutoMovieRecoveryCameraChartCreation.IResult,
  ],
  checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
  matching?: AutoMovieRecoveryBudgetCallback.ICheckpointStatus,
): IAutoMovieResult<IAutoMovieRecoveryCameraPairEstimate, IAutoMovieRecoveryError, IAutoMovieRecoveryCameraPairEstimate | null> {
  const identity: Pick<
    IAutoMovieRecoveryCameraPairEstimate.IObservations,
    "schema" | "objectId"
  > = {
    schema: "automovie-recovery-camera-pair-estimate-v1",
    objectId: input.objectId,
  };
  const observations: Omit<
    IAutoMovieRecoveryCameraPairEstimate.IObservations,
    keyof typeof identity
  > = {
    policy: { ...input.policy },
    budget: { ...input.budget },
    sources: input.views.map(
      (
        view: (typeof input.views)[number],
      ): IAutoMovieRecoveryCameraPairEstimate["sources"][number] => ({
        id: view.id,
        sourceSha256: view.sourceSha256,
        pixelProvenance: view.pixelProvenance,
        width: view.width,
        height: view.height,
        camera: {
          ...view.camera,
          focalPx: [...view.camera.focalPx],
          principalPointPx: [...view.camera.principalPointPx],
        },
      }),
    ),
    features: features.map(
      (
        feature: (typeof features)[number],
        at: number,
      ): IAutoMovieRecoveryCameraPairEstimate["features"][number] => ({
        viewId: input.views[at]!.id,
        extractor: feature.extractor,
        rawResponses: feature.rawResponses,
        validCandidates: feature.validCandidates,
        selectedBeforeDescriptor: feature.selectedBeforeDescriptor,
        observedDescriptors: feature.points.length,
        zeroDescriptors: feature.zeroDescriptors,
      }),
    ),
    matches: matches.map(
      (
        match: (typeof matches)[number],
      ): IAutoMovieRecoveryCameraPairEstimate["matches"][number] => ({
        firstFeatureIndex: match.firstIndex,
        secondFeatureIndex: match.secondIndex,
        firstPx: [...match.first],
        secondPx: [...match.second],
        descriptorDistanceRatio: match.descriptorDistanceRatio,
        squaredDescriptorDistance: match.squaredDescriptorDistance,
        epipolarInlier: false,
        homographyInlier: false,
      }),
    ),
  };
  const refusalReasons: string[] = [];
  function interrupted(
    failure: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.ICancelled>,
    consensus: IAutoMovieRecoveryCameraPairEstimate["consensus"],
  ): IAutoMovieResult.IFailure<IAutoMovieRecoveryCameraPairEstimate, IAutoMovieRecoveryError> {
    const [firstReason, ...rest] = [
      ...refusalReasons,
      ...failure.errors.map(({ reason }): string => reason),
    ];
    return {
      ...failure,
      value: {
        ...identity,
        ...observations,
        success: false,
        refusalReasons: [firstReason ?? "interrupted", ...rest],
        consensus,
        pose: null,
      },
    };
  }
  if (matching?.success === false) return interrupted(matching, null);
  if (matches.length < PAIRS)
    return {
      success: true,
      value: {
        ...identity,
        success: false,
        refusalReasons: ["insufficient-appearance-matches"],
        ...observations,
        consensus: null,
        pose: null,
      },
    };
  const first: [number, number][] = matches.map(
    (match: (typeof matches)[number]): [number, number] => match.first,
  );
  const second: [number, number][] = matches.map(
    (match: (typeof matches)[number]): [number, number] => match.second,
  );
  const p: typeof input.policy = input.policy,
    b: typeof input.budget = input.budget;
  const fitted: ReturnType<typeof fitRecoveryEpipolarConsensus> =
    fitRecoveryEpipolarConsensus(
      first,
      second,
      charts[0],
      charts[1],
      p,
      b,
      (
        completed: number,
        total: number,
      ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus =>
        checkpoint("epipolar-consensus", completed, total),
    );
  if (!fitted.success) return interrupted(fitted, null);
  const epipolar: IAutoMovieRecoveryEpipolarConsensusFitting.IResult = fitted.value;
  const consensus: NonNullable<
    IAutoMovieRecoveryCameraPairEstimate["consensus"]
  > = {
    trials: epipolar.trials,
    requiredTrialsAtFinalSupport: epipolar.requiredTrialsAtFinalSupport,
    conditionalTrialTargetMet: epipolar.conditionalTrialTargetMet,
    numericalRefusals: epipolar.numericalRefusals,
    localRefinements: epipolar.localRefinements,
    localRefinementRefusals: epipolar.localRefinementRefusals,
    finalReestimations: epipolar.finalReestimations,
    finalRefinementConverged: false,
    optimizerFits: [],
    finalDesignSingularRatio: null,
    inliers: 0,
    inlierFraction: 0,
    medianSymmetricPointLinePx: null,
    p90SymmetricPointLinePx: null,
    inlierImageHullFractions: null,
    positiveDepthFraction: null,
    medianParallaxRadians: null,
    allPositiveDepthCounts: [],
    homography: null,
  };
  function pick(
    points: readonly [number, number][],
    indices: readonly number[],
  ): [number, number][] {
    return indices.map((at: number): [number, number] => points[at]!);
  }
  /** What the pairs say about one motion before its geometry is measured. */
  function open(
    score: IAutoMovieRecoveryCameraResidualsScore.IResult,
    refinement: IAutoMovieRecoveryEpipolarModelRefinement.IResult | null,
  ): IReading {
    const reasons: string[] = [];
    if (!refinement?.converged)
      reasons.push(refinement?.refusal ?? "unresolved-final-refinement");
    if (score.indices.length < p.minimumInliers) reasons.push("inlier-count");
    if (score.indices.length / matches.length < p.minimumInlierFraction)
      reasons.push("inlier-fraction");
    return { score, refinement, reasons, measured: null };
  }
  function measure(
    reading: IReading,
    matrix: readonly number[] | null,
  ): IReading {
    const { score, reasons } = reading;
    if (matrix === null || score.indices.length <= PAIRS)
      return { ...reading, reasons: [...reasons, "insufficient-calibrated-support"] };
    const measured: IRecoveryCameraMotionMeasurement = measureRecoveryCameraMotion(
      matrix,
      score.indices,
      first,
      second,
      charts,
      p,
      b,
    );
    return { ...reading, measured, reasons: [...reasons, ...measured.reasons] };
  }
  /** Write one reading into the published record. */
  function adopt({ score, refinement, measured }: IReading): void {
    observations.matches.forEach(
      (match: (typeof observations.matches)[number]): void => {
        match.epipolarInlier = false;
      },
    );
    for (const at of score.indices)
      observations.matches[at]!.epipolarInlier =
      true;
    consensus.inliers = score.indices.length;
    consensus.inlierFraction = score.indices.length / matches.length;
    consensus.finalRefinementConverged =
      refinement?.converged === true && measured?.supportKept !== false;
    consensus.optimizerFits = (refinement?.fits ?? []).map(
      (
        fit: NonNullable<typeof refinement>["fits"][number],
      ): NonNullable<
        IAutoMovieRecoveryCameraPairEstimate["consensus"]
      >["optimizerFits"][number] => ({
        iterations: fit.iterations,
        acceptedSteps: fit.acceptedSteps,
        termination: fit.termination,
        converged: fit.converged,
        initialCost: fit.initialCost,
        finalCost: fit.finalCost,
        minimumLocalDesignRatio: fit.minimumLocalDesignRatio,
      }),
    );
    consensus.finalDesignSingularRatio =
      refinement?.fits.at(-1)?.minimumLocalDesignRatio ?? null;
    if (measured === null) return;
    consensus.medianSymmetricPointLinePx = measured.medianSymmetricPointLinePx;
    consensus.p90SymmetricPointLinePx = measured.p90SymmetricPointLinePx;
    consensus.positiveDepthFraction =
      measured.pose?.positiveDepthFraction ?? null;
    consensus.medianParallaxRadians =
      measured.pose?.medianParallaxRadians ?? null;
    consensus.allPositiveDepthCounts =
      measured.pose?.allPositiveDepthCounts.slice() ?? [];
    consensus.inlierImageHullFractions = [
      measureHullFraction(pick(first, score.indices), input.views[0]!),
      measureHullFraction(pick(second, score.indices), input.views[1]!),
    ];
  }
  function publish(
    { measured }: IReading,
  ): IAutoMovieRecoveryCameraRelativePose {
    const { rotation, translation, relativeProjectionDiscrepancy } = measured!.pose!;
    return {
      gauge: "first-camera-unit-baseline",
      metricScale: "unknown",
      rotation: rotation.slice(),
      translation: [...translation],
      essentialProjectionDiscrepancy: relativeProjectionDiscrepancy,
    };
  }
  if (!epipolar.conditionalTrialTargetMet)
    refusalReasons.push("epipolar-search-budget");
  const common: number = refusalReasons.length;
  let main: IReading = open(epipolar.score, epipolar.finalRefinement);
  refusalReasons.push(...main.reasons);
  adopt(main);
  const qualifying: ReturnType<typeof checkpoint> = checkpoint(
    "camera-qualification",
    0,
    1,
  );
  if (qualifying?.success === false) return interrupted(qualifying, consensus);
  main = measure(main, epipolar.matrix);
  refusalReasons.splice(common, Infinity, ...main.reasons);
  adopt(main);
  let alternatives: IReading[] = [],
    still: boolean = false;
  const indices: number[] = main.score.indices;
  if (indices.length >= 4) {
    const inlierFirst: [number, number][] = pick(first, indices),
      inlierSecond: [number, number][] = pick(second, indices);
    const homographyFit: ReturnType<typeof fitRecoveryHomographyConsensus> =
      fitRecoveryHomographyConsensus(
        inlierFirst,
        inlierSecond,
        p,
        b,
        (
          completed: number,
          total: number,
        ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus =>
          checkpoint("homography-consensus", completed, total),
      );
    if (!homographyFit.success) return interrupted(homographyFit, consensus);
    const homography: IAutoMovieRecoveryHomographyConsensusFitting.IResult = homographyFit.value;
    const turned: ReturnType<typeof countRecoveryTurnedPairs> = countRecoveryTurnedPairs(
      inlierFirst,
      inlierSecond,
      charts,
      p.maximumHomographyTransferPx,
      b.maxSingularSweeps,
    );
    still = turned !== null && turned.count >= homography.forbiddenSupport;
    consensus.homography = {
      population: homography.population,
      support: homography.score.indices.length,
      forbiddenSupport: homography.forbiddenSupport,
      trials: homography.trials,
      requiredTrialsAtForbiddenSupport:
        homography.requiredTrialsAtForbiddenSupport,
      conditionalTrialTargetMet: homography.conditionalTrialTargetMet,
      forbiddenOverlapFound: homography.forbiddenOverlapFound,
      rotation: still ? turned!.rotation : null,
      numericalRefusals: homography.numericalRefusals,
      refitRefusals: homography.refitRefusals,
    };
    for (const local of homography.score.indices)
      observations.matches[indices[local]!]!.homographyInlier = true;
    const shared: string[] = refusalReasons.slice(0, common);
    if (still) shared.push("pure-rotation");
    else if (homography.forbiddenOverlapFound) {
      const readings: IReading[] = [main];
      const plane: number[] = homography.score.indices.map(
        (local: number): number => indices[local]!,
      );
      for (const motion of solveRecoveryPlanarMotions(
        homography.model!.matrix,
        pick(first, plane),
        pick(second, plane),
        charts,
        b.maxSingularSweeps,
      )) {
        const { matrix } = createRecoveryPoseModel(
          motion,
          charts[0],
          charts[1],
        );
        let refined: IAutoMovieRecoveryEpipolarModelRefinement.IResult;
        try {
          refined = refineRecoveryEpipolarModel(
            matrix,
            scoreRecoveryEpipolarMatrix(matrix, first, second, p.maximumSampsonErrorPx),
            first,
            second,
            charts[0],
            charts[1],
            p,
            b,
          );
        } catch (error: unknown) {
          if (readRecoverySolverRefusal(error) === null) throw error;
          consensus.localRefinementRefusals++;
          continue;
        }
        const reading: IReading = measure(
          open(refined.score, refined),
          refined.matrix,
        );
        if (
          !readings.some((other: IReading): boolean => sharesMotion(other, reading))
        )
          readings.push(reading);
      }
      readings.sort(
        (one: IReading, other: IReading): number =>
          Number(one.reasons.length > 0) - Number(other.reasons.length > 0) ||
          (excelsRecoveryResiduals(one.score, other.score) ? -1 : excelsRecoveryResiduals(other.score, one.score) ? 1 : 0),
      );
      main = readings[0]!;
      alternatives =
        readings.slice(1).filter((
        { reasons }: IReading,
      ): boolean => reasons.length === 0);
      adopt(main);
    } else if (!homography.conditionalTrialTargetMet)
      // A plane that was not found could hide a second motion.
      shared.push("homography-search-budget");
    refusalReasons.splice(0, Infinity, ...shared, ...main.reasons);
  }
  const [firstRefusal, ...otherRefusals] = refusalReasons;
  let result: IAutoMovieRecoveryCameraPairEstimate;
  if (firstRefusal === undefined && main.measured?.pose)
    result = {
      ...identity,
      success: true,
      refusalReasons: [],
      ...observations,
      consensus,
      pose: publish(main),
      alternatives: alternatives.map((
        reading: IReading,
      ): IAutoMovieRecoveryCameraPairAlternative => ({
        pose: publish(reading),
        inliers: reading.score.indices.length,
        medianSymmetricPointLinePx: reading.measured!.medianSymmetricPointLinePx!,
      })),
    };
  else
    result = {
      ...identity,
      success: false,
      refusalReasons: [
        firstRefusal ?? "unresolved-final-pose",
        ...otherRefusals,
      ],
      ...observations,
      consensus,
      pose: still || !main.measured?.pose ? null : publish(main),
    };
  const finished: ReturnType<typeof checkpoint> = checkpoint(
    "camera-qualification",
    1,
    1,
  );
  if (finished?.success === false) return { ...finished, value: result };
  return { success: true, value: result };
}

/** The part of an image that the convex hull of its points covers. */
function measureHullFraction(
  points: readonly [number, number][],
  view: { width: number; height: number },
): number {
  const hull: IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D()(
    points.map(
      (point: [number, number]): IAutoMovieVector3 => ({
        x: point[0] / view.width,
        y: 0,
        z: point[1] / view.height,
      }),
    ),
  );
  let twiceArea: number = 0;
  for (let edge: number = 0; edge < hull.length; edge++) {
    const a: IAutoMovieVector3 = hull[edge]!,
      next: IAutoMovieVector3 = hull[(edge + 1) % hull.length]!;
    twiceArea += a.x * next.z - a.z * next.x;
  }
  return Math.abs(twiceArea) / 2;
}

/** Whether two readings are one motion within the end of the search. */
function sharesMotion(one: IReading, other: IReading): boolean {
  const a: IRecoveryCameraMotionMeasurement["pose"] = one.measured?.pose ??
    null,
    b: IRecoveryCameraMotionMeasurement["pose"] = other.measured?.pose ?? null;
  if (a === null || b === null) return false;
  return (
    recoveryNorm([
      ...a.rotation.map((value: number, at: number): number => value - b.rotation[at]!),
      ...a.translation.map((value: number, at: number): number => value - b.translation[at]!),
    ]) <= Math.sqrt(RECOVERY_LEAST_SQUARES_RULES.step)
  );
}

/** Five pairs fix the three turns and the direction of the baseline. */
const PAIRS: number = 5;

/** One motion with its support, its fit and what speaks against it. */
interface IReading {
  readonly score: IAutoMovieRecoveryCameraResidualsScore.IResult;
  readonly refinement: IAutoMovieRecoveryEpipolarModelRefinement.IResult | null;
  readonly measured: IRecoveryCameraMotionMeasurement | null;
  readonly reasons: readonly string[];
}
