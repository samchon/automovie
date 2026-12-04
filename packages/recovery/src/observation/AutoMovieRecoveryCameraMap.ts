import {
  AutoMovieEngineMath,
  AutoMovieEngineMatrix3,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieRecoverySceneWorkKind,
  AutoMovieVector3Tuple,
  IAutoMovieQrDesignReduction,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapEstimate,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryCameraPairAdmission,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraPointTriangulation,
  IAutoMovieRecoveryCameraPoseSelection,
  IAutoMovieRecoveryCameraResidualsScore,
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryCheckpointReporting,
  IAutoMovieRecoveryCurvatureAdmission,
  IAutoMovieRecoveryCurvatureReport,
  IAutoMovieRecoveryEpipolarConsensusFitting,
  IAutoMovieRecoveryEpipolarErrorsMeasurement,
  IAutoMovieRecoveryFeasibleArithmetic,
  IAutoMovieRecoveryFeasibleCandidate,
  IAutoMovieRecoveryFeasibleDiagnostics,
  IAutoMovieRecoveryFeasibleDirection,
  IAutoMovieRecoveryFeasibleDirectionReport,
  IAutoMovieRecoveryFeasibleFit,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryFeasibleMapLinearization,
  IAutoMovieRecoveryFeasibleMapReporting,
  IAutoMovieRecoveryFeasibleMapWork,
  IAutoMovieRecoveryFeasibleModel,
  IAutoMovieRecoveryFeasibleProblem,
  IAutoMovieRecoveryFeasibleReportCapacity,
  IAutoMovieRecoveryFeasibleTrialSelection,
  IAutoMovieRecoveryFeasibleTrials,
  IAutoMovieRecoveryHomographyConsensusFitting,
  IAutoMovieRecoveryImageDirectionSolverCreation,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageFeaturesMatching,
  IAutoMovieRecoveryMapCurvatureBlocks,
  IAutoMovieRecoveryMapCurvatureFit,
  IAutoMovieRecoveryMapDesignFactor,
  IAutoMovieRecoveryMapDesignFit,
  IAutoMovieRecoveryMapElimination,
  IAutoMovieRecoveryMapEvaluation,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapJointFit,
  IAutoMovieRecoveryMapJointPreparation,
  IAutoMovieRecoveryMapJointResult,
  IAutoMovieRecoveryMapJointStep,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapLocalCurvature,
  IAutoMovieRecoveryMapMetric,
  IAutoMovieRecoveryMapMetricFit,
  IAutoMovieRecoveryMapMetricScales,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryMapState,
  IAutoMovieRecoveryMapTriangularMetric,
  IAutoMovieRecoveryPoseModelCreation,
  IAutoMovieRecoveryPoseResidualsLinearize,
  IAutoMovieRecoveryRegularizationReport,
  IAutoMovieRecoveryRegularizationUpdate,
  IAutoMovieRecoveryRelativePoseStep,
  IAutoMovieRecoveryResectionConsensus,
  IAutoMovieRecoverySceneAttempt,
  IAutoMovieRecoverySceneCandidate,
  IAutoMovieRecoverySceneCheckpoint,
  IAutoMovieRecoverySceneCheckpointTrace,
  IAutoMovieRecoverySceneFeasibleRouting,
  IAutoMovieRecoverySceneGrowth,
  IAutoMovieRecoverySceneLandmark,
  IAutoMovieRecoveryScenePointEvaluation,
  IAutoMovieRecoverySceneQueue,
  IAutoMovieRecoverySceneRay,
  IAutoMovieRecoverySceneRegistration,
  IAutoMovieRecoverySceneTriangulation,
  IAutoMovieRecoverySceneWork,
  IAutoMovieRecoverySqpArc,
  IAutoMovieRecoverySqpMix,
  IAutoMovieRecoverySqpOptions,
  IAutoMovieRecoverySqpReport,
  IAutoMovieRecoverySqpTightening,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
  IAutoMovieRecoveryUntiltedEstimate,
  IAutoMovieSimplexAtom,
  IAutoMovieSimplexBudget,
  IAutoMovieSimplexMinimum,
  IAutoMovieSingularDecomposition,
  IAutoMovieSingularMatrixBudget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieRecoveryCameraGeometry } from "../geometry/AutoMovieRecoveryCameraGeometry";
import { AutoMovieRecoveryFeasibleCapacityError } from "./AutoMovieRecoveryFeasibleCapacityError";
import { AutoMovieRecoveryObservation } from "./AutoMovieRecoveryObservation";
import { AutoMovieRecoveryTrackLineage } from "./AutoMovieRecoveryTrackLineage";
import { assertRecoveryCameraMapControls } from "./internal/assertRecoveryCameraMapControls";
import { assertRecoveryCameraSeedControls } from "./internal/assertRecoveryCameraSeedControls";
import { evaluateRecoveryMapProjectionChart } from "./internal/evaluateRecoveryMapProjectionChart";
import { prepareRecoveryCameraViewSet } from "./internal/prepareRecoveryCameraViewSet";
import { rotateRecoveryCameraFrame } from "./internal/rotateRecoveryCameraFrame";
import { transformRecoveryMapPoint } from "./internal/transformRecoveryMapPoint";
import { validateRecoveryMapMetricScales } from "./internal/validateRecoveryMapMetricScales";

/** Public operations for Auto Movie Recovery Camera Map. */
export namespace AutoMovieRecoveryCameraMap {
  /**
   * Admit exactly three fixed RGB8 views with unique identities and supplied
   * corrected pinhole calibration. Return their charts in input order. Views
   * zero and one have a separate seed pixel cap within the aggregate cap.
   * Invalid view metadata, seed or map controls, or chart arithmetic throws
   * before extraction.
   */
  export function admitCameraMap(
    input: IAutoMovieRecoveryCameraMapInput,
  ): IAutoMovieRecoveryCameraChartCreation.IResult[] {
    if (input.views.length !== 3)
      throw new Error("invalid-camera-map: a three-view map is required");
    assertRecoveryCameraSeedControls(input.seedPolicy, input.seedBudget);
    assertRecoveryCameraMapControls(input.policy, input.budget);
    return prepareRecoveryCameraViewSet(
      input,
      input.budget.maxPixels,
      input.seedBudget.maxPixels,
    ).charts;
  }

  /**
   * Admit exactly two fixed RGB8 views with unique identities under one
   * asserted scene. Return their row-major pinhole matrices and analytic
   * inverses in source order, with the total pixel count. Invalid provenance,
   * raster size, policy, budgets or chart arithmetic throws before extraction.
   */
  export function admitCameraPair(
    input: IAutoMovieRecoveryCameraPairInput,
  ): IAutoMovieRecoveryCameraPairAdmission.IResult {
    if (input.views.length !== 2)
      throw new Error("invalid-camera-input: a two-view pair is required");
    assertRecoveryCameraSeedControls(input.policy, input.budget);
    const { charts, pixels }: prepareRecoveryCameraViewSet.IViewSet =
      prepareRecoveryCameraViewSet(
        input,
        input.budget.maxPixels,
        input.budget.maxPixels,
      );
    return { charts: [charts[0]!, charts[1]!], pixels };
  }

  /**
   * Admit at least three fixed RGB8 views within the scene's view cap, and
   * return supplied corrected pinhole charts in source order. Views zero and
   * one define the seed and have a separate pixel cap. Invalid view metadata,
   * controls, aggregate pixels or chart arithmetic throws before extraction.
   */
  export function admitCameraScene(
    input: IAutoMovieRecoveryCameraSceneInput,
  ): IAutoMovieRecoveryCameraChartCreation.IResult[] {
    if (input.views.length < 3)
      throw new Error(
        "invalid-camera-scene: a set of at least three views is required",
      );
    const budget: typeof input.budget = input.budget;
    if (
      [
        budget.maxViews,
        budget.maxCameraAttempts,
        budget.maxTotalResectionTrials,
        budget.maxTriangulations,
        budget.maxJointFits,
        budget.maxLinearWork,
        budget.maxResidentLinearEntries,
      ].some((limit: number): boolean => limit < 1) ||
      budget.maxViews < 3
    )
      throw new Error(
        "invalid-camera-scene: invalid view or incremental work budget",
      );
    if (input.views.length > budget.maxViews)
      throw new Error("invalid-camera-scene: views exceed the view budget");
    assertRecoveryCameraSeedControls(input.seedPolicy, input.seedBudget);
    assertRecoveryCameraMapControls(input.policy, budget);
    return prepareRecoveryCameraViewSet(
      input,
      budget.maxPixels,
      input.seedBudget.maxPixels,
    ).charts;
  }

  /**
   * Construct row-major pinhole calibration and analytic inverse from admitted
   * focal lengths, skew and principal point in pixels. Integer coordinates
   * identify pixel centres. Nonpositive focal lengths or pixel increments lost
   * in the binary64 round trip throw.
   */
  export function createCameraChart(
    view: IAutoMovieRecoveryCameraPairInput["views"][number],
  ): IAutoMovieRecoveryCameraChartCreation.IResult {
    const [fx, fy]: [number, number] = view.camera.focalPx;
    const [cx, cy]: [number, number] = view.camera.principalPointPx;
    const skew: number = view.camera.skewPx;
    const sx: number = 1 / fx,
      sy: number = 1 / fy,
      skewRatio: number = skew / fy;
    const matrix: number[] = [fx, skew, cx, 0, fy, cy, 0, 0, 1];
    const inverse: number[] = [
      sx,
      -skewRatio * sx,
      (skewRatio * cy - cx) * sx,
      0,
      sy,
      -cy * sy,
      0,
      0,
      1,
    ];
    if (fx <= 0 || fy <= 0)
      throw new Error(
        "camera-chart: pinhole calibration inverse is not representable",
      );
    const coordinates: [number, number][] = [
      [0, 0],
      [1, 0],
      [0, 1],
      [view.width - 1, 0],
      [view.width - 1, view.height - 1],
    ];
    const rays: [number, number, number][] = [];
    const tolerance: number =
      256 * Number.EPSILON * Math.max(1, view.width, view.height);
    for (const point of coordinates) {
      const ray: [number, number, number] = AutoMovieEngineMatrix3.apply(
        inverse,
        [...point, 1],
      );
      const back: [number, number, number] = AutoMovieEngineMatrix3.apply(
        matrix,
        ray,
      );
      if (
        Math.abs(back[0] - point[0]) > tolerance ||
        Math.abs(back[1] - point[1]) > tolerance ||
        back[2] !== 1
      )
        throw new Error(
          "camera-chart: supplied pixel-centre round trip loses image increments",
        );
      rays.push(ray);
    }
    if (rays[1]![0] <= rays[0]![0] || rays[2]![1] <= rays[0]![1])
      throw new Error(
        "camera-chart: distinct image-axis increments are not representable",
      );
    return { matrix, inverse };
  }

  /**
   * Qualify the relative pose of two admitted calibrated views from their
   * tentative correspondences. The accepted record contains measured consensus
   * and a transform in the first camera's unit-baseline gauge. A refusal keeps
   * its reasons and measured observations. Progress callback errors propagate.
   */
  export function createCameraEstimate(
    input: IAutoMovieRecoveryCameraPairInput,
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    matches: IAutoMovieRecoveryImageFeaturesMatching.IResult,
    charts: [
      IAutoMovieRecoveryCameraChartCreation.IResult,
      IAutoMovieRecoveryCameraChartCreation.IResult,
    ],
    checkpoint: (phase: string, completed: number, total: number) => void,
  ): IAutoMovieRecoveryCameraPairEstimate {
    const identity: Pick<
      IAutoMovieRecoveryCameraPairEstimate.IObservations,
      "schema" | "objectId" | "cohort"
    > = {
      schema: "automovie-recovery-camera-pair-estimate-v1",
      objectId: input.objectId,
      cohort: input.cohort,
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
          rawCorners: feature.rawCorners,
          validCandidates: feature.validCandidates,
          selectedBeforeDescriptor: feature.selectedBeforeDescriptor,
          observedDescriptors: feature.points.length,
          zeroDescriptors: feature.zeroDescriptors,
          invalidSupportDescriptors: feature.invalidSupportDescriptors,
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
    if (matches.length < 8)
      return {
        ...identity,
        success: false,
        refusalReasons: ["insufficient-appearance-matches"],
        ...observations,
        consensus: null,
        pose: null,
      };
    const refusalReasons: string[] = [];
    const first: [number, number][] = matches.map(
      (match: (typeof matches)[number]): [number, number] => match.first,
    );
    const second: [number, number][] = matches.map(
      (match: (typeof matches)[number]): [number, number] => match.second,
    );
    const p: typeof input.policy = input.policy,
      b: typeof input.budget = input.budget;
    const epipolar: IAutoMovieRecoveryEpipolarConsensusFitting.IResult =
      AutoMovieRecoveryCameraGeometry.fitEpipolarConsensus(
        first,
        second,
        charts[0],
        charts[1],
        p,
        b,
        (completed: number, total: number): void =>
          checkpoint("epipolar-consensus", completed, total),
      );
    const indices: number[] = epipolar.score.indices;
    for (const at of indices) observations.matches[at]!.epipolarInlier = true;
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
      finalRefinementConverged: epipolar.finalRefinement?.converged === true,
      optimizerFits: (epipolar.finalRefinement?.fits ?? []).map(
        (
          fit: NonNullable<typeof epipolar.finalRefinement>["fits"][number],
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
      ),
      finalDesignSingularRatio: null,
      inliers: indices.length,
      inlierFraction: indices.length / matches.length,
      medianSymmetricPointLinePx: null,
      p90SymmetricPointLinePx: null,
      inlierImageHullFractions: null,
      positiveDepthFraction: null,
      medianParallaxRadians: null,
      allPositiveDepthCounts: [],
      homography: null,
    };
    if (!epipolar.conditionalTrialTargetMet)
      refusalReasons.push("epipolar-search-budget");
    if (!epipolar.finalRefinement?.converged)
      refusalReasons.push(
        epipolar.finalRefinement?.refusal ?? "unresolved-final-refinement",
      );
    if (indices.length < p.minimumInliers) refusalReasons.push("inlier-count");
    if (consensus.inlierFraction < p.minimumInlierFraction)
      refusalReasons.push("inlier-fraction");
    const inlierFirst: [number, number][] = indices.map(
      (at: number): [number, number] => first[at]!,
    );
    const inlierSecond: [number, number][] = indices.map(
      (at: number): [number, number] => second[at]!,
    );
    let pose: IAutoMovieRecoveryCameraPoseSelection.IResult | null = null;
    checkpoint("camera-qualification", 0, 1);
    if (epipolar.matrix !== null && indices.length >= 8) {
      try {
        consensus.finalDesignSingularRatio = AutoMovieRecoveryCameraGeometry.fitEpipolarMatrix(
          inlierFirst,
          inlierSecond,
          p.minimumDesignSingularRatio,
          b.maxSingularSweeps,
        ).designSingularRatio;
      } catch (error: unknown) {
        if (!AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(error)) throw error;
        refusalReasons.push("final-design-degeneracy");
      }
      try {
        pose = AutoMovieRecoveryCameraGeometry.selectCameraPose(
          epipolar.matrix,
          inlierFirst,
          inlierSecond,
          charts[0],
          charts[1],
          p.minimumDesignSingularRatio,
          b.maxSingularSweeps,
        );
        consensus.positiveDepthFraction = pose.positiveDepthFraction;
        consensus.medianParallaxRadians = pose.medianParallaxRadians;
        consensus.allPositiveDepthCounts = pose.allPositiveDepthCounts.slice();
        if (!pose.uniqueWinner) refusalReasons.push("pose-ambiguity");
        if (pose.positiveDepthFraction < p.minimumPositiveDepthFraction)
          refusalReasons.push("cheirality");
        if (
          pose.medianParallaxRadians === null ||
          pose.medianParallaxRadians < p.minimumParallaxRadians
        )
          refusalReasons.push("low-parallax");
        const allErrors: IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult =
          AutoMovieRecoveryCameraGeometry.measureEpipolarErrors(
            pose.fundamental,
            first,
            second,
          );
        const actualScore: IAutoMovieRecoveryCameraResidualsScore.IResult =
          AutoMovieRecoveryCameraGeometry.scoreCameraResiduals(
            allErrors.map(
              (error: (typeof allErrors)[number]): number | null =>
                error?.signedSampsonPx ?? null,
            ),
            p.maximumSampsonErrorPx,
          );
        if (
          actualScore.indices.length !== indices.length ||
          !actualScore.indices.every(
            (at: number, index: number): boolean => at === indices[index],
          )
        ) {
          refusalReasons.push("final-essential-support-changed");
          consensus.finalRefinementConverged = false;
        }
        if (indices.some((at: number): boolean => allErrors[at] === null))
          refusalReasons.push("undefined-final-epipolar-lines");
        // Retain every finite final inlier error, including errors above the policy
        // limits. Applying those limits here would conceal the failing tail.
        const statistics: IAutoMovieRecoveryCameraResidualsScore.IResult =
          AutoMovieRecoveryCameraGeometry.scoreCameraResiduals(
            indices.map(
              (at: number): number | null =>
                allErrors[at]?.symmetricPointLinePx ?? null,
            ),
            Number.MAX_VALUE,
          );
        consensus.medianSymmetricPointLinePx = statistics.medianPx;
        consensus.p90SymmetricPointLinePx = statistics.p90Px;
        if (
          statistics.medianPx === null ||
          statistics.p90Px === null ||
          statistics.medianPx > p.maximumMedianErrorPx ||
          statistics.p90Px > p.maximumP90ErrorPx
        )
          refusalReasons.push("calibrated-pixel-residual");
      } catch (error: unknown) {
        if (!AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(error)) throw error;
        refusalReasons.push("unresolved-final-pose");
        pose = null;
      }
      const fractions: number[] = [];
      const hullOf: (
        points: readonly IAutoMovieVector3[],
      ) => IAutoMovieVector3[] = AutoMovieEngineMath.prepareConvexHull2D();
      for (const [at, points] of [inlierFirst, inlierSecond].entries()) {
        const view: (typeof input.views)[number] = input.views[at]!;
        const hull: IAutoMovieVector3[] = hullOf(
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
        const fraction: number = Math.abs(twiceArea) / 2;
        fractions.push(fraction);
      }
      consensus.inlierImageHullFractions = [fractions[0]!, fractions[1]!];
    } else refusalReasons.push("insufficient-calibrated-support");
    if (indices.length >= 4) {
      const homography: IAutoMovieRecoveryHomographyConsensusFitting.IResult =
        AutoMovieRecoveryCameraGeometry.fitHomographyConsensus(
          inlierFirst,
          inlierSecond,
          p,
          b,
          (completed: number, total: number): void =>
            checkpoint("homography-consensus", completed, total),
        );
      consensus.homography = {
        population: homography.population,
        support: homography.score.indices.length,
        forbiddenSupport: homography.forbiddenSupport,
        trials: homography.trials,
        requiredTrialsAtForbiddenSupport:
          homography.requiredTrialsAtForbiddenSupport,
        conditionalTrialTargetMet: homography.conditionalTrialTargetMet,
        forbiddenOverlapFound: homography.forbiddenOverlapFound,
        numericalRefusals: homography.numericalRefusals,
        refitRefusals: homography.refitRefusals,
      };
      for (const local of homography.score.indices)
        observations.matches[indices[local]!]!.homographyInlier = true;
      if (homography.forbiddenOverlapFound)
        refusalReasons.push("homography-ambiguity");
      else if (!homography.conditionalTrialTargetMet)
        refusalReasons.push("homography-search-budget");
    }
    const [firstRefusal, ...otherRefusals] = refusalReasons;
    let result: IAutoMovieRecoveryCameraPairEstimate;
    if (firstRefusal === undefined && pose !== null)
      result = {
        ...identity,
        success: true,
        refusalReasons: [],
        ...observations,
        consensus,
        pose: {
          gauge: "first-camera-unit-baseline",
          metricScale: "unknown",
          rotation: pose.rotation.slice(),
          translation: [...pose.translation],
          essentialProjectionDiscrepancy: pose.relativeProjectionDiscrepancy,
        },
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
        pose: null,
      };
    checkpoint("camera-qualification", 1, 1);
    return result;
  }

  /**
   * Initialize a sparse map from three admitted charts and their observed
   * feature pairs. Views zero and one provide the conditional unit-baseline
   * seed. Resection uses only seed-supported landmarks. Returns accepted,
   * seed-only or refused geometry with explicit reasons and fitting
   * diagnostics.
   */
  export function createCameraMap(
    input: IAutoMovieRecoveryCameraMapInput,
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    pairs: readonly IAutoMovieRecoveryTrackPair[],
    descriptorComparisons: number,
    checkpoint: (phase: string, completed: number, total: number) => void,
  ): IAutoMovieRecoveryCameraMapEstimate {
    const seedInput: IAutoMovieRecoveryCameraPairInput = {
      schema: "automovie-recovery-camera-pair-v1",
      objectId: input.objectId,
      rigidity: input.rigidity,
      cohort: input.cohort,
      views: input.views.slice(0, 2),
      policy: input.seedPolicy,
      budget: input.seedBudget,
    };
    const seed: IAutoMovieRecoveryCameraPairEstimate =
      AutoMovieRecoveryCameraMap.createCameraEstimate(
        seedInput,
        features.slice(0, 2),
        pairs[0]!.forward,
        [charts[0]!, charts[1]!],
        checkpoint,
      );
    const linked: IAutoMovieRecoveryTrackLinkage = AutoMovieRecoveryObservation.linkCameraTracks(
      features,
      pairs,
      input.budget,
    );
    const third: (typeof input.views)[number] = input.views[2]!;
    const result: IAutoMovieRecoveryCameraMapEstimate = {
      schema: "automovie-recovery-camera-map-estimate-v1",
      objectId: input.objectId,
      cohort: input.cohort,
      status: "refused",
      refusalReasons: [],
      sources: [
        ...seed.sources,
        {
          id: third.id,
          sourceSha256: third.sourceSha256,
          pixelProvenance: third.pixelProvenance,
          width: third.width,
          height: third.height,
          camera: {
            ...third.camera,
            focalPx: [...third.camera.focalPx],
            principalPointPx: [...third.camera.principalPointPx],
          },
        },
      ],
      seed,
      policy: { ...input.policy },
      budget: { ...input.budget },
      gauge: "first-camera-unit-seed-baseline",
      metricScale: "unknown",
      poses: [null, null, null],
      landmarks: [],
      featureCounts: features.map(
        (feature: (typeof features)[number]): number => feature.points.length,
      ),
      descriptorComparisons,
      intersectionMatches: linked.intersectionMatches,
      linkedObservations: linked.linkedObservations,
      linkedTracks: linked.components,
      conflictingTracks: linked.conflictingComponents,
      untriangulatedTracks: 0,
      refusedSeedPoints: 0,
      unresolvedSeedPoints: 0,
      nonpositiveSeedPoints: 0,
      lowParallaxSeedPoints: 0,
      reprojectionRefusedSeedPoints: 0,
      resection: null,
      joint: null,
      maximumReprojectionErrorPx: null,
      minimumPointParallaxDegrees: null,
    };
    if (seed.pose === null) {
      result.untriangulatedTracks = linked.tracks.length;
      result.refusalReasons.push("seed-refused");
      return result;
    }
    result.status = "seed-only";
    const firstPose: IAutoMovieRecoveryMapPose = {
      rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      translation: [0, 0, 0],
    };
    const seedPose: IAutoMovieRecoveryMapPose = {
      rotation: seed.pose.rotation.slice(),
      translation: [...seed.pose.translation],
    };
    result.poses = [firstPose, seedPose, null];
    const support: Set<string> = new Set(
      seed.matches
        .filter(
          (match: (typeof seed.matches)[number]): boolean => match.epipolarInlier,
        )
        .map(
          (match: (typeof seed.matches)[number]): string =>
            `${match.firstFeatureIndex}:${match.secondFeatureIndex}`,
        ),
    );
    const candidates: ICreateRecoveryCameraMapCandidate[] = [];
    for (let at: number = 0; at < linked.tracks.length; at++) {
      checkpoint("seed-landmarks", at, linked.tracks.length);
      const track: (typeof linked.tracks)[number] = linked.tracks[at]!;
      const first: (typeof track.observations)[number] | undefined =
        track.observations.find(
          (observation: (typeof track.observations)[number]): boolean =>
            observation.viewIndex === 0,
        );
      const second: typeof first = track.observations.find(
        (observation: (typeof track.observations)[number]): boolean =>
          observation.viewIndex === 1,
      );
      if (
        !first ||
        !second ||
        !support.has(`${first.featureIndex}:${second.featureIndex}`)
      ) {
        result.untriangulatedTracks++;
        continue;
      }
      const triangulated: IAutoMovieRecoveryCameraPointTriangulation.IResult =
        AutoMovieRecoveryCameraGeometry.triangulateCameraPoint(
          first.pixel,
          second.pixel,
          charts[0]!,
          charts[1]!,
          seedPose,
          input.policy.minimumDesignSingularRatio,
          input.budget.maxSingularSweeps,
        );
      if (triangulated === null) {
        result.refusedSeedPoints++;
        result.unresolvedSeedPoints++;
        continue;
      }
      const nonpositive: boolean = !triangulated.positiveDepth;
      const lowParallax: boolean =
        (Math.min(
          triangulated.parallaxRadians,
          Math.PI - triangulated.parallaxRadians,
        ) *
          180) /
          Math.PI <
        input.policy.minimumPointParallaxDegrees;
      const pixelRefusal: boolean =
        Math.max(
          triangulated.firstReprojectionPx,
          triangulated.secondReprojectionPx,
        ) > input.policy.maximumReprojectionErrorPx;
      if (nonpositive) result.nonpositiveSeedPoints++;
      if (lowParallax) result.lowParallaxSeedPoints++;
      if (pixelRefusal) result.reprojectionRefusedSeedPoints++;
      if (nonpositive || lowParallax || pixelRefusal) {
        result.refusedSeedPoints++;
        continue;
      }
      const landmark: number = result.landmarks.length;
      result.landmarks.push({
        id: track.id,
        point: [...triangulated.point],
        observations: [first, second].map(
          (observation: typeof first): NonNullable<typeof first> => ({
            ...observation!,
            pixel: [...observation!.pixel],
          }),
        ),
      });
      const target: (typeof track.observations)[number] | undefined =
        track.observations.find(
          (observation: (typeof track.observations)[number]): boolean =>
            observation.viewIndex === 2,
        );
      if (target)
        candidates.push({
          landmark,
          pixel: [...target.pixel],
          featureIndex: target.featureIndex,
        });
    }
    if (candidates.length < input.policy.minimumResectionInliers) {
      result.refusalReasons.push("insufficient-existing-map-observations");
      return result;
    }
    const resection: IAutoMovieRecoveryResectionConsensus =
      AutoMovieRecoveryCameraGeometry.fitResectionConsensus(
        candidates.map(
          (candidate: (typeof candidates)[number]): [number, number, number] =>
            result.landmarks[candidate.landmark]!.point,
        ),
        candidates.map(
          (candidate: (typeof candidates)[number]): [number, number] =>
            candidate.pixel,
        ),
        charts[2]!.matrix,
        charts[2]!.inverse,
        input.policy,
        input.budget,
        (): void => checkpoint("camera-resection", 0, 1),
      );
    result.resection = {
      candidates: candidates.length,
      inliers: resection.indices.length,
      trials: resection.trials,
      requiredTrials: resection.requiredTrials,
      localRefinements: resection.localRefinements,
      numericalRefusals: resection.numericalRefusals,
      finalRefits: resection.finalRefits,
      stable: resection.stable,
      converged: resection.refinement?.converged ?? null,
      refusalReasons: resection.refusalReasons.slice(),
    };
    if (resection.pose === null) {
      result.refusalReasons.push(...resection.refusalReasons);
      return result;
    }
    const joined: IAutoMovieRecoveryMapLandmark[] = result.landmarks.map(
      (
        landmark: IAutoMovieRecoveryMapLandmark,
      ): IAutoMovieRecoveryMapLandmark => ({
        id: landmark.id,
        point: [...landmark.point],
        observations: landmark.observations.map(
          (
            observation: (typeof landmark.observations)[number],
          ): typeof observation => ({
            ...observation,
            pixel: [...observation.pixel],
          }),
        ),
      }),
    );
    for (const index of resection.indices) {
      const candidate: (typeof candidates)[number] = candidates[index]!;
      joined[candidate.landmark]!.observations.push({
        viewIndex: 2,
        featureIndex: candidate.featureIndex,
        pixel: [...candidate.pixel],
      });
    }
    let joint: IAutoMovieRecoveryMapJointResult;
    try {
      joint = AutoMovieRecoveryCameraMap.refineCameraMap(
        [firstPose, seedPose, resection.pose],
        joined,
        charts.map((chart: (typeof charts)[number]): number[] => chart.matrix),
        input.policy,
        input.budget,
        (): void => {},
      );
    } catch (error: unknown) {
      if (
        !(error instanceof Error) ||
        error.name !== "Error" ||
        !/^(camera-map:|singular-matrix:|matrix3:)/.test(error.message)
      )
        throw error;
      result.refusalReasons.push(`joint-numerical-refusal: ${error.message}`);
      return result;
    }
    checkpoint("joint-refinement", 1, 1);
    result.joint = joint.report;
    if (!joint.report.converged)
      result.refusalReasons.push("joint-not-converged");
    const back: number[] = AutoMovieEngineMatrix3.transpose(
      joint.poses[1]!.rotation,
    );
    const cameraCentre: [number, number, number] = AutoMovieEngineMatrix3.apply(
      back,
      joint.poses[1]!.translation.map((value: number): number => -value),
    );
    let maximumError: number = 0,
      minimumAngle: number = Infinity;
    for (const landmark of joint.landmarks) {
      for (const observation of landmark.observations) {
        const projected: IAutoMovieRecoveryMapProjection | null =
          AutoMovieRecoveryCameraMap.projectMapPoint(
            joint.poses[observation.viewIndex]!,
            landmark.point,
            charts[observation.viewIndex]!.matrix,
          );
        if (projected === null) {
          if (!result.refusalReasons.includes("nonpositive-final-depth"))
            result.refusalReasons.push("nonpositive-final-depth");
          continue;
        }
        maximumError = Math.max(
          maximumError,
          Math.hypot(
            projected.pixel[0] - observation.pixel[0],
            projected.pixel[1] - observation.pixel[1],
          ),
        );
      }
      const a: number[] = landmark.point.slice(),
        b: number[] = landmark.point.map(
          (value: number, at: number): number => value - cameraCentre[at]!,
        );
      const normA: number = Math.hypot(...a),
        normB: number = Math.hypot(...b);
      for (let axis: number = 0; axis < 3; axis++) {
        a[axis] = a[axis]! / normA;
        b[axis] = b[axis]! / normB;
      }
      const cross: number = Math.hypot(
        a[1]! * b[2]! - a[2]! * b[1]!,
        a[2]! * b[0]! - a[0]! * b[2]!,
        a[0]! * b[1]! - a[1]! * b[0]!,
      );
      minimumAngle = Math.min(
        minimumAngle,
        (Math.atan2(
          cross,
          Math.abs(
            a.reduce(
              (sum: number, value: number, at: number): number =>
                sum + value * b[at]!,
              0,
            ),
          ),
        ) *
          180) /
          Math.PI,
      );
    }
    result.maximumReprojectionErrorPx =
      maximumError !== Infinity &&
      !result.refusalReasons.includes("nonpositive-final-depth")
        ? maximumError
        : null;
    result.minimumPointParallaxDegrees =
      minimumAngle !== Infinity ? minimumAngle : null;
    if (maximumError > input.policy.maximumReprojectionErrorPx)
      result.refusalReasons.push("final-reprojection-error");
    if (minimumAngle < input.policy.minimumPointParallaxDegrees)
      result.refusalReasons.push("final-point-parallax");
    if (Math.abs(Math.hypot(...joint.poses[1]!.translation) - 1) > 1e-10)
      result.refusalReasons.push("seed-gauge-drift");
    if (result.refusalReasons.length === 0) {
      result.status = "accepted-sparse-map";
      result.poses = joint.poses;
      result.landmarks = joint.landmarks;
    }
    return result;
  }

  /**
   * Grow one sparse component from globally linked calibrated observations.
   * Start with source views zero and one. Omit optional feasible settings to
   * use the default joint fitting route. Each accepted pose, point and
   * observation shares the unit seed-baseline gauge. Failed candidates retain
   * the prior component and report why growth stopped.
   */
  export function createCameraScene(
    input: IAutoMovieRecoveryCameraSceneInput,
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    pairs: readonly IAutoMovieRecoveryTrackPair[],
    descriptorComparisons: number,
    checkpoint: (phase: string, completed: number, total: number) => void,
    feasible?: IAutoMovieRecoveryFeasibleJointOptions | undefined,
  ): IAutoMovieRecoveryCameraSceneEstimate {
    // An absent request keeps the original post-seed ledger allocation. An
    // explicit request owns the same single ledger before its setup charge.
    const routingWork: IAutoMovieRecoverySceneWork | null =
      feasible === undefined
        ? null
        : {
            cameraAttempts: 0,
            resectionTrials: 0,
            triangulations: 0,
            triangulationRefusals: 0,
            jointFits: 0,
            jointIterationAttempts: 0,
            linearWork: 0,
          };
    let routing: IAutoMovieRecoverySceneFeasibleRouting | null =
      routingWork === null
        ? null
        : AutoMovieRecoveryCameraMap.prepareSceneFeasibleRouting(
            input.budget,
            feasible!,
            routingWork,
          );
    let callbackFailed: boolean = false;
    const notify: typeof checkpoint =
      routing === null
        ? checkpoint
        : (phase: string, completed: number, total: number): void => {
            AutoMovieRecoveryCameraMap.spendSceneWork(
              routingWork!,
              routing!.execution,
              "linearWork",
              32,
            );
            try {
              checkpoint(phase, completed, total);
            } catch (error: unknown) {
              callbackFailed = true;
              throw error;
            }
          };
    const linked: IAutoMovieRecoveryTrackLinkage = AutoMovieRecoveryObservation.linkCameraTracks(
      features,
      pairs,
      routing?.execution ?? input.budget,
    );
    const trackById: Map<number, (typeof linked.tracks)[number]> = new Map(
      linked.tracks.map(
        (
          track: (typeof linked.tracks)[number],
        ): [number, (typeof linked.tracks)[number]] => [track.id, track],
      ),
    );
    const seed: IAutoMovieRecoveryCameraPairEstimate =
      AutoMovieRecoveryTrackLineage.initializeSceneSeed(
        input,
        features,
        charts,
        pairs,
        linked.tracks,
        checkpoint,
      );
    const result: IAutoMovieRecoveryCameraSceneEstimate = {
      schema: "automovie-recovery-camera-scene-estimate-v1",
      objectId: input.objectId,
      cohort: input.cohort,
      status: "refused",
      stopReason: "seed-refused",
      refusalReasons: [],
      sources: input.views.map(
        (
          view: (typeof input.views)[number],
        ): IAutoMovieRecoveryCameraSceneEstimate["sources"][number] => ({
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
      seed,
      policy: { ...input.policy },
      budget: routing?.declared ?? { ...input.budget },
      gauge: "first-camera-unit-seed-baseline",
      metricScale: "unknown",
      poses: input.views.map((): null => null),
      registeredViews: [],
      unregisteredViews: input.views.map((_: unknown, at: number): number => at),
      registration: [],
      revision: 0,
      landmarks: [],
      featureCounts: features.map(
        (feature: (typeof features)[number]): number => feature.points.length,
      ),
      descriptorComparisons,
      intersectionMatches: linked.intersectionMatches,
      linkedTracks: linked.components,
      conflictingTracks: linked.conflictingComponents,
      untriangulatedTracks: linked.tracks.length,
      attempts: [],
      work: routingWork ?? {
        cameraAttempts: 0,
        resectionTrials: 0,
        triangulations: 0,
        triangulationRefusals: 0,
        jointFits: 0,
        jointIterationAttempts: 0,
        linearWork: 0,
      },
      joint: null,
      maximumReprojectionErrorPx: null,
      minimumPointParallaxDegrees: null,
    };
    function numerical(error: unknown): boolean {
      return (
        error instanceof Error &&
        error.name === "Error" &&
        /^(camera-map:|singular-matrix:|matrix3:|qr-design:)/.test(error.message)
      );
    }
    function budgetError(error: unknown): boolean {
      return error instanceof Error && error.name === "RecoverySceneBudget";
    }
    let support: IAutoMovieRecoverySceneCandidate[][] =
      AutoMovieRecoveryCameraMap.collectSceneSupport(
        result.landmarks,
        trackById,
        input.views.length,
      );
    function finish(): IAutoMovieRecoveryCameraSceneEstimate {
      result.registration = AutoMovieRecoveryCameraMap.describeSceneRegistration(result, support);
      return result;
    }
    function commit(proposal: IAutoMovieRecoverySceneCheckpoint): void {
      result.poses = proposal.poses;
      result.landmarks = proposal.landmarks;
      result.joint = proposal.joint;
      result.maximumReprojectionErrorPx = proposal.maximumReprojectionErrorPx;
      result.minimumPointParallaxDegrees = proposal.minimumPointParallaxDegrees;
      result.registeredViews = result.poses.flatMap(
        (pose: IAutoMovieRecoveryMapPose | null, at: number): number[] =>
          pose === null ? [] : [at],
      );
      result.unregisteredViews = result.poses.flatMap(
        (pose: IAutoMovieRecoveryMapPose | null, at: number): number[] =>
          pose === null ? [at] : [],
      );
      result.untriangulatedTracks =
        linked.tracks.length - result.landmarks.length;
      result.status =
        result.registeredViews.length > 2
          ? "accepted-sparse-component"
          : "seed-only";
      support = AutoMovieRecoveryCameraMap.collectSceneSupport(
        result.landmarks,
        trackById,
        input.views.length,
      );
    }
    if (seed.pose === null) {
      result.refusalReasons.push("seed-pair-refused");
      return finish();
    }
    const initialPoses: (IAutoMovieRecoveryMapPose | null)[] = input.views.map(
      (): null => null,
    );
    initialPoses[0] = {
      rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      translation: [0, 0, 0],
    };
    initialPoses[1] = {
      rotation: seed.pose.rotation.slice(),
      translation: [...seed.pose.translation],
    };
    try {
      if (routing !== null)
        routing = AutoMovieRecoveryCameraMap.prepareSceneReportCapacity(
          routing,
          result.work,
        );
      const initial: IAutoMovieRecoverySceneCheckpoint =
        AutoMovieRecoveryCameraMap.completeSceneCheckpoint(
          initialPoses,
          [],
          linked.tracks,
          charts,
          input.policy,
          routing?.execution ?? input.budget,
          result.work,
          (): void => notify("scene-seed-component", 0, 1),
          AutoMovieRecoveryCameraMap.createSceneSeedReportObserver(
            result,
            result.work,
            routing?.execution ?? input.budget,
          ),
          undefined,
          routing?.feasible,
          routing?.reporting,
        );
      if (!initial.accepted) {
        result.refusalReasons.push(...initial.reasons);
        return finish();
      }
      delete result.refusedSeedJoint;
      commit(initial);
    } catch (error: unknown) {
      if (callbackFailed) throw error;
      if (
        !numerical(error) &&
        !budgetError(error) &&
        !(error instanceof AutoMovieRecoveryFeasibleCapacityError)
      )
        throw error;
      result.stopReason = budgetError(error)
        ? "budget-exhausted"
        : "seed-refused";
      result.refusalReasons.push(
        error instanceof Error ? error.message : String(error),
      );
      return finish();
    }
    let exhausted: boolean = false;
    while (result.unregisteredViews.length > 0 && !exhausted) {
      const queue: IAutoMovieRecoverySceneQueue[] = result.unregisteredViews
        .map(
          (view: number): IAutoMovieRecoverySceneQueue => ({
            view,
            candidates: support[view]!,
          }),
        )
        .filter(
          (item: IAutoMovieRecoverySceneQueue): boolean =>
            item.candidates.length >= input.policy.minimumResectionInliers,
        )
        .sort(
          (
            a: IAutoMovieRecoverySceneQueue,
            b: IAutoMovieRecoverySceneQueue,
          ): number =>
            b.candidates.length - a.candidates.length ||
            (input.views[a.view]!.id < input.views[b.view]!.id
              ? -1
              : input.views[a.view]!.id > input.views[b.view]!.id
                ? 1
                : 0),
        );
      let grew: boolean = false;
      for (const item of queue) {
        checkpoint(
          "scene-camera-attempt",
          result.registeredViews.length,
          input.views.length,
        );
        const attempt: IAutoMovieRecoverySceneAttempt = {
          viewIndex: item.view,
          revision: result.revision,
          candidates: item.candidates.length,
          outcome: "resection-refused",
          reasons: [],
          resection: null,
          joint: null,
          proposedLandmarks: null,
          proposedObservations: null,
        };
        try {
          AutoMovieRecoveryCameraMap.spendSceneWork(
            result.work,
            routing?.execution ?? input.budget,
            "cameraAttempts",
            1,
          );
          result.attempts.push(attempt);
          // Normalized twelve-column DLT, its factors and six-coordinate
          // resection scratch are bounded before candidate coordinate arrays.
          AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
            routing?.execution ?? input.budget,
            result.registeredViews.length,
            result.landmarks.reduce(
              (
                sum: number,
                landmark: (typeof result.landmarks)[number],
              ): number => sum + landmark.observations.length,
              0,
            ),
            result.landmarks.length,
            128 * item.candidates.length + 2048,
          );
          const resection: IAutoMovieRecoveryResectionConsensus =
            AutoMovieRecoveryCameraGeometry.fitResectionConsensus(
              item.candidates.map(
                (
                  candidate: (typeof item.candidates)[number],
                ): [number, number, number] =>
                  result.landmarks[candidate.landmark]!.point,
              ),
              item.candidates.map(
                (candidate: (typeof item.candidates)[number]): [number, number] =>
                  candidate.observation.pixel,
              ),
              charts[item.view]!.matrix,
              charts[item.view]!.inverse,
              input.policy,
              routing?.execution ?? input.budget,
              (): void =>
                notify(
                  "scene-resection",
                  result.work.resectionTrials,
                  (routing?.execution ?? input.budget).maxTotalResectionTrials,
                ),
              (): void => {
                AutoMovieRecoveryCameraMap.spendSceneWork(
                  result.work,
                  routing?.execution ?? input.budget,
                  "resectionTrials",
                  1,
                );
              },
            );
          attempt.resection = {
            candidates: item.candidates.length,
            inliers: resection.indices.length,
            trials: resection.trials,
            requiredTrials: resection.requiredTrials,
            localRefinements: resection.localRefinements,
            numericalRefusals: resection.numericalRefusals,
            finalRefits: resection.finalRefits,
            stable: resection.stable,
            converged: resection.refinement?.converged ?? null,
            refusalReasons: resection.refusalReasons.slice(),
          };
          if (resection.pose === null) {
            attempt.reasons = resection.refusalReasons.slice();
            continue;
          }
          const proposedPoses: (IAutoMovieRecoveryMapPose | null)[] =
            result.poses.slice();
          proposedPoses[item.view] = resection.pose;
          attempt.outcome = "joint-refused";
          const proposal: IAutoMovieRecoverySceneCheckpoint =
            AutoMovieRecoveryCameraMap.completeSceneCheckpoint(
              proposedPoses,
              result.landmarks,
              linked.tracks,
              charts,
              input.policy,
              routing?.execution ?? input.budget,
              result.work,
              (): void =>
                notify(
                  "scene-joint-component",
                  result.registeredViews.length,
                  input.views.length,
                ),
              (
                points: number,
                observations: number,
                report: IAutoMovieRecoverySceneAttempt["joint"],
              ): void => {
                attempt.proposedLandmarks = points;
                attempt.proposedObservations = observations;
                attempt.joint = report;
              },
              undefined,
              routing?.feasible,
              routing?.reporting,
            );
          attempt.joint = proposal.joint;
          attempt.proposedLandmarks = proposal.proposedLandmarks;
          attempt.proposedObservations = proposal.proposedObservations;
          if (!proposal.accepted) {
            attempt.reasons = proposal.reasons;
            continue;
          }
          commit(proposal);
          result.revision++;
          attempt.outcome = "accepted";
          grew = true;
          break;
        } catch (error: unknown) {
          if (callbackFailed) throw error;
          if (
            !numerical(error) &&
            !budgetError(error) &&
            !(error instanceof AutoMovieRecoveryFeasibleCapacityError)
          )
            throw error;
          attempt.reasons.push(
            error instanceof Error ? error.message : String(error),
          );
          if (budgetError(error)) {
            attempt.outcome = "budget-exhausted";
            exhausted = true;
            result.refusalReasons.push(...attempt.reasons);
            break;
          }
        }
      }
      if (!grew) break;
    }
    result.stopReason =
      result.unregisteredViews.length === 0
        ? "all-registered"
        : exhausted
          ? "budget-exhausted"
          : "no-qualified-growth";
    if (result.stopReason === "no-qualified-growth")
      result.refusalReasons.push("no-further-qualified-camera-transaction");
    return finish();
  }

  /**
   * Factor two finite direction columns and return their singular-value ratio
   * and reusable least-squares solve. Supply the caller's admission ratio. A
   * weak direction system throws. Each solve takes one value per direction in
   * the original view order and returns two coordinate coefficients.
   */
  export function createImageDirectionSolver(
    directions: readonly [number, number][],
    minimumRatio: number,
  ): IAutoMovieRecoveryImageDirectionSolverCreation.IResult {
    let r00: number = 0;
    for (const row of directions) r00 = Math.hypot(r00, row[0]);
    if (r00 <= 0)
      throw new Error(
        "weak-support-directions: first direction column is degenerate",
      );
    const q0: number[] = directions.map(
      (row: readonly [number, number]): number => row[0] / r00,
    );
    let r01: number = directions.reduce(
      (sum: number, row: readonly [number, number], index: number): number =>
        sum + q0[index] * row[1],
      0,
    );
    const residual: number[] = directions.map(
      (row: readonly [number, number], index: number): number =>
        row[1] - q0[index] * r01,
    );
    const correction: number = residual.reduce(
      (sum: number, value: number, index: number): number =>
        sum + q0[index] * value,
      0,
    );
    r01 += correction;
    let r11: number = 0;
    for (let index: number = 0; index < residual.length; index++) {
      residual[index] -= correction * q0[index];
      r11 = Math.hypot(r11, residual[index]);
    }
    const largest: number =
      (Math.hypot(r00 + r11, r01) + Math.hypot(r00 - r11, r01)) / 2;
    const ratio: number = (r00 / largest) * (r11 / largest);
    if (ratio < minimumRatio)
      throw new Error(
        "weak-support-directions: supplied camera columns do not identify both section axes",
      );
    const q1: number[] = residual.map((value: number): number => value / r11);
    return {
      ratio,
      solve: (values: readonly number[]): [number, number] => {
        if (values.length !== directions.length)
          throw new Error("Direction right-hand side must retain every view");
        let first: number = 0,
          second: number = 0;
        for (let index: number = 0; index < values.length; index++) {
          first += q0[index] * values[index];
          second += q1[index] * values[index];
        }
        const z: number = second / r11,
          x: number = (first - r01 * z) / r00;
        return [x, z];
      },
    };
  }

  /**
   * Build the pixel epipolar matrix and five local derivatives from a near-unit
   * two-view translation. Rotation acts on the left in radians. The returned
   * tangent basis gives the two dimensionless translation increments.
   * Unresolved or nonunit gauge throws.
   */
  export function createPoseModel(
    pose: IRecoveryPoseModelPose,
    first: IRecoveryInverseCameraChart,
    second: IRecoveryInverseCameraChart,
  ): IRecoveryPoseModel {
    const t: readonly [number, number, number] = pose.translation;
    if (Math.abs(Math.hypot(...t) - 1) > 1e-10)
      throw new Error("camera-refinement: translation must have unit gauge");
    let least: number = 0;
    for (let at: number = 1; at < 3; at++)
      if (Math.abs(t[at]!) < Math.abs(t[least]!)) least = at;
    const projection: number[] = t.map(
      (value: number, at: number): number =>
        (at === least ? 1 : 0) - value * t[least]!,
    );
    const norm: number = Math.hypot(...projection);
    if (norm <= 0) throw new Error("camera-refinement: unresolved tangent basis");
    const a: [number, number, number] = [
      projection[0]! / norm,
      projection[1]! / norm,
      projection[2]! / norm,
    ];
    const b: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      { x: t[0], y: t[1], z: t[2] },
      { x: a[0], y: a[1], z: a[2] },
    );
    const tangent: [number, number, number][] = [a, [b.x, b.y, b.z]];
    const tx: number[] = AutoMovieEngineMatrix3.skew(t);
    const inverseTranspose: number[] = AutoMovieEngineMatrix3.transpose(
      second.inverse,
    );
    const essentials: number[][] = [
      AutoMovieEngineMatrix3.multiply(tx, pose.rotation),
    ];
    for (const axis of [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ])
      essentials.push(
        AutoMovieEngineMatrix3.multiply(
          tx,
          AutoMovieEngineMatrix3.multiply(
            AutoMovieEngineMatrix3.skew(axis),
            pose.rotation,
          ),
        ),
      );
    for (const direction of tangent)
      essentials.push(
        AutoMovieEngineMatrix3.multiply(
          AutoMovieEngineMatrix3.skew(direction),
          pose.rotation,
        ),
      );
    const matrices: number[][] = essentials.map(
      (essential: number[]): number[] =>
        AutoMovieEngineMatrix3.multiply(
          inverseTranspose,
          AutoMovieEngineMatrix3.multiply(essential, first.inverse),
        ),
    );
    return { matrix: matrices[0]!, derivatives: matrices.slice(1), tangent };
  }

  /**
   * Linearize the robust camera-map objective and each retained pixel-error
   * disk. Camera step coordinates precede three coordinates per landmark. The
   * objective uses squared pixels; the inequality and its offset are
   * dimensionless. A nonpositive point depth, unresolved seed tangent or an
   * already infeasible pixel observation throws.
   */
  export function linearizeFeasibleMap(
    state: IAutoMovieRecoveryMapState,
    intrinsics: readonly (readonly number[])[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
  ): IAutoMovieRecoveryFeasibleMapLinearization {
    const cameraWidth: number = 6 * state.poses.length - 7;
    const width: number = cameraWidth + 3 * state.landmarks.length;
    const gradient: number[] = new Array<number>(width).fill(0);
    const constraints: IAutoMovieSimplexAtom[] = [];
    const tangent: [number, number, number][] | null =
      AutoMovieRecoveryCameraMap.differentiateMapTangent(
        state.poses[1]!.translation,
        AutoMovieRecoveryCameraMap.createMapTangent(state.poses[1]!.translation),
      );
    if (tangent === null)
      throw new Error("camera-map-chart: nonrepresentable seed differential");
    const blocks: (readonly IAutoMovieRecoveryMapJointBlock[])[number][] = [];
    for (let point: number = 0; point < state.landmarks.length; point++) {
      const landmark: (typeof state.landmarks)[number] = state.landmarks[point]!;
      const block: (typeof blocks)[number] = {
        pointRows: [],
        cameraRows: [],
        right: [],
      };
      for (const observation of landmark.observations) {
        const view: number = observation.viewIndex;
        const projection: IAutoMovieRecoveryMapProjection | null =
          AutoMovieRecoveryCameraMap.projectMapPoint(
            state.poses[view]!,
            landmark.point,
            intrinsics[view]!,
          );
        if (projection === null)
          throw new Error("camera-feasible: nonpositive model depth");
        const residual: number[] = projection.pixel.map(
          (value: number, axis: number): number =>
            value - observation.pixel[axis]!,
        );
        const norm: number = Math.hypot(...residual);
        const offset: number =
          1 - (norm / policy.maximumReprojectionErrorPx) ** 2;
        if (offset < 0)
          throw new Error("camera-feasible: feasible pixel disk required");
        const hypotenuse: number = Math.hypot(1, norm / policy.lossScalePx);
        const weight: number = 1 / Math.sqrt(hypotenuse);
        const start: number = view === 1 ? 0 : 5 + 6 * (view - 2);
        const cameraCount: number = view === 0 ? 0 : view === 1 ? 5 : 6;
        const indices: number[] = [
          ...Array.from(
            { length: cameraCount },
            (_: unknown, axis: number): number => start + axis,
          ),
          cameraWidth + 3 * point,
          cameraWidth + 3 * point + 1,
          cameraWidth + 3 * point + 2,
        ];
        const values: number[] = new Array<number>(indices.length).fill(0);
        for (let axis: number = 0; axis < 2; axis++) {
          const camera: number[] = new Array<number>(cameraWidth).fill(0);
          const local: number[] = projection.cameraJacobian[axis]!;
          if (view === 1) {
            for (let column: number = 0; column < 3; column++)
              camera[column] = local[column]!;
            for (let column: number = 0; column < 2; column++)
              camera[3 + column] = tangent[column]!.reduce(
                (sum: number, value: number, at: number): number =>
                  sum + value * local[3 + at]!,
                0,
              );
          } else if (view >= 2)
            for (let column: number = 0; column < 6; column++)
              camera[start + column] = local[column]!;
          const derivatives: number[] = [
            ...indices
              .slice(0, cameraCount)
              .map((column: number): number => camera[column]!),
            ...projection.pointJacobian[axis]!,
          ];
          for (let entry: number = 0; entry < indices.length; entry++) {
            gradient[indices[entry]!]! +=
              (derivatives[entry]! * residual[axis]!) / hypotenuse;
            values[entry]! +=
              ((2 * residual[axis]!) / policy.maximumReprojectionErrorPx) *
              (derivatives[entry]! / policy.maximumReprojectionErrorPx);
          }
          block.cameraRows.push(
            camera.map((value: number): number => value * weight),
          );
          block.pointRows.push(
            projection.pointJacobian[axis]!.map(
              (value: number): number => value * weight,
            ),
          );
          block.right.push(-residual[axis]! * weight);
        }
        constraints.push({ indices, values, offset });
      }
      blocks.push(block);
    }
    return {
      blocks,
      rows: [
        {
          indices: Array.from(
            { length: width },
            (_: unknown, axis: number): number => axis,
          ),
          values: gradient,
          offset: 0,
        },
        ...constraints,
      ],
    };
  }

  /**
   * Evaluate signed pixel Sampson residuals and their five-coordinate Jacobian
   * for ordered paired image points. Each row differentiates both epipolar
   * incidence and normal length. Mismatched pairs, an incompatible model or
   * undefined epipolar lines throw.
   */
  export function linearizePoseResiduals(
    model: IAutoMovieRecoveryPoseModelCreation.IResult,
    first: readonly (readonly [number, number])[],
    second: readonly (readonly [number, number])[],
  ): IAutoMovieRecoveryPoseResidualsLinearize.IResult {
    if (first.length !== second.length || model.derivatives.length !== 5)
      throw new Error(
        "camera-refinement: paired points and five derivatives required",
      );
    const matrices: number[][] = [model.matrix, ...model.derivatives];
    const transposes: number[][] = matrices.map((matrix: number[]): number[] =>
      AutoMovieEngineMatrix3.transpose(matrix),
    );
    const residuals: number[] = [],
      jacobian: number[][] = [];
    for (let at: number = 0; at < first.length; at++) {
      const x: number[] = [...first[at]!, 1],
        y: number[] = [...second[at]!, 1];
      const l2: [number, number, number] = AutoMovieEngineMatrix3.apply(
        model.matrix,
        x,
      );
      const l1: [number, number, number] = AutoMovieEngineMatrix3.apply(
        transposes[0]!,
        y,
      );
      const denominator: number = Math.hypot(l1[0], l1[1], l2[0], l2[1]);
      const incidence: number = y[0]! * l2[0] + y[1]! * l2[1] + l2[2];
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (
        denominator <= 0 ||
        denominator === Infinity ||
        Math.abs(incidence) === Infinity
      )
        throw new Error("camera-refinement: undefined epipolar normal");
      const residual: number = incidence / denominator;
      const row: number[] = [];
      for (let parameter: number = 0; parameter < 5; parameter++) {
        const dl2: [number, number, number] = AutoMovieEngineMatrix3.apply(
          model.derivatives[parameter]!,
          x,
        );
        const dl1: [number, number, number] = AutoMovieEngineMatrix3.apply(
          transposes[parameter + 1]!,
          y,
        );
        const de: number = y[0]! * dl2[0] + y[1]! * dl2[1] + dl2[2];
        const relativeNormDerivative: number =
          (l1[0] / denominator) * (dl1[0] / denominator) +
          (l1[1] / denominator) * (dl1[1] / denominator) +
          (l2[0] / denominator) * (dl2[0] / denominator) +
          (l2[1] / denominator) * (dl2[1] / denominator);
        row.push(de / denominator - residual * relativeNormDerivative);
      }
      residuals.push(residual);
      jacobian.push(row);
    }
    return { residuals, jacobian };
  }

  /**
   * Projects a world point and returns its calibrated pixel Jacobians.
   *
   * Supply the world-to-camera pose and row-major camera intrinsics. Columns of
   * the camera Jacobian describe left rotation in radians and additive
   * translation in the camera frame. Point columns describe world coordinates.
   * The result gives camera depth in the same units as the pose and point.
   * Nonpositive depth returns null. Unrepresentable arithmetic throws.
   */
  export function projectMapPoint(
    pose: IAutoMovieRecoveryMapPose,
    point: Readonly<AutoMovieVector3Tuple>,
    intrinsic: readonly number[],
  ): IAutoMovieRecoveryMapProjection | null {
    /*
     * Project a finite world point and differentiate the calibrated pixel chart.
     * Rotation increments act on R alone on the left, while t has an independent
     * additive camera-frame increment. Point derivatives are in world coordinates.
     * Nonpositive depth has no supported projection and returns null.
     */
    const { rotated, camera: q }: transformRecoveryMapPoint.ICoordinates =
      transformRecoveryMapPoint(pose, point);
    if (q.some(overflowed))
      throw new Error("camera-map: nonrepresentable camera coordinates");
    if (q[2]! <= 0) return null;
    const { pixel, gradient }: evaluateRecoveryMapProjectionChart.IChart =
      evaluateRecoveryMapProjectionChart(q, intrinsic);
    const skew: number[] = AutoMovieEngineMatrix3.skew(rotated);
    const cameraJacobian: number[][] = [],
      pointJacobian: number[][] = [];
    for (const row of gradient) {
      const camera: number[] = new Array<number>(6),
        world: number[] = new Array<number>(3);
      for (let column: number = 0; column < 3; column++) {
        let cameraValue: number = 0,
          pointValue: number = 0;
        for (let at: number = 0; at < 3; at++) {
          cameraValue += row[at]! * skew[3 * at + column]!;
          pointValue += row[at]! * pose.rotation[3 * at + column]!;
        }
        camera[column] = -cameraValue;
        camera[3 + column] = row[column]!;
        world[column] = pointValue;
      }
      cameraJacobian.push(camera);
      pointJacobian.push(world);
    }
    if (
      pixel.some(overflowed) ||
      cameraJacobian.some((row: number[]): boolean => row.some(overflowed)) ||
      pointJacobian.some((row: number[]): boolean => row.some(overflowed))
    )
      throw new Error("camera-map: nonrepresentable projection derivative");
    return { pixel, depth: q[2]!, cameraJacobian, pointJacobian };
  }

  /**
   * Refine registered cameras and landmarks in one gauge using their fixed
   * pixel observations. The first pose must be identity. The seed translation
   * keeps its near-unit radius, and later translations are unrestricted. Omit
   * feasible options for robust local least squares. Explicit feasible options
   * select the hard-pixel route. Invalid population, gauge or resident limits
   * throw.
   */
  export function refineCameraMap(
    initialPoses: readonly IAutoMovieRecoveryMapPose[],
    initialLandmarks: readonly IAutoMovieRecoveryMapLandmark[],
    intrinsics: readonly (readonly number[])[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraMapBudget,
    checkpoint: () => void,
    charge: ((work: number) => void) | undefined = (): void => {},
    feasible?: IAutoMovieRecoveryFeasibleJointOptions | undefined,
    reportCapacity?: IAutoMovieRecoveryFeasibleReportCapacity | undefined,
  ): IAutoMovieRecoveryMapJointResult {
    if (feasible !== undefined)
      return AutoMovieRecoveryCameraMap.refineCameraMapFeasible(
        initialPoses,
        initialLandmarks,
        intrinsics,
        policy,
        budget,
        feasible,
        checkpoint,
        charge,
        reportCapacity,
      );
    if (
      initialPoses.length < 2 ||
      intrinsics.length !== initialPoses.length ||
      initialLandmarks.length < 6 ||
      initialLandmarks.length > budget.maxTracks
    )
      throw new Error(
        "camera-map: at least two cameras and bounded landmarks required",
      );
    if (
      initialPoses[0]!.rotation.length !== 9 ||
      initialPoses[0]!.rotation.some(
        (value: number, at: number): boolean =>
          value !== (at === 0 || at === 4 || at === 8 ? 1 : 0),
      ) ||
      initialPoses[0]!.translation.some((value: number): boolean => value !== 0)
    )
      throw new Error("camera-map: identity first-camera gauge required");
    let poses: IAutoMovieRecoveryMapPose[] = initialPoses.map(
      (pose: IAutoMovieRecoveryMapPose): IAutoMovieRecoveryMapPose => ({
        rotation: pose.rotation.slice(),
        translation: [...pose.translation],
      }),
    );
    let landmarks: IAutoMovieRecoveryMapLandmark[] = initialLandmarks.map(
      (
        landmark: IAutoMovieRecoveryMapLandmark,
      ): IAutoMovieRecoveryMapLandmark => ({
        id: landmark.id,
        point: [...landmark.point],
        observations: landmark.observations.map(
          (
            observation: (typeof landmark.observations)[number],
          ): typeof observation => ({
            ...observation,
            pixel: [...observation.pixel],
          }),
        ),
      }),
    );
    const observationCount: number = landmarks.reduce(
      (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
        sum + landmark.observations.length,
      0,
    );
    const cameraWidth: number = 6 * poses.length - 7;
    const localEntries: number =
      Math.max(2 * observationCount, 2 * poses.length + 3) * (cameraWidth + 4);
    const reducedEntries: number =
      (2 * observationCount + 2 * cameraWidth) * cameraWidth;
    const sweepWork: number =
      4 * (2 * observationCount + landmarks.length) * cameraWidth * cameraWidth +
      4 * budget.maxSingularSweeps * cameraWidth * cameraWidth * cameraWidth +
      54 * budget.maxSingularSweeps * (observationCount + landmarks.length);
    if (
      observationCount > budget.maxObservations ||
      localEntries > budget.maxLinearEntries ||
      reducedEntries > budget.maxLinearEntries
    )
      throw new Error("camera-map: joint observation budget exceeded");
    for (const landmark of landmarks) {
      const views: number[] = landmark.observations.map(
        (observation: (typeof landmark.observations)[number]): number =>
          observation.viewIndex,
      );
      if (
        views.length < 2 ||
        views.length > poses.length ||
        new Set(views).size !== views.length ||
        views.some((view: number): boolean => view < 0 || view >= poses.length)
      )
        throw new Error(
          "camera-map: distinct registered observations required per landmark",
        );
    }
    function evaluate(
      cameras: readonly IAutoMovieRecoveryMapPose[],
      points: readonly IAutoMovieRecoveryMapLandmark[],
    ): IAutoMovieRecoveryMapEvaluation | null {
      const tangent: [number, number, number][] | null =
        AutoMovieRecoveryCameraMap.differentiateMapTangent(
          cameras[1]!.translation,
          AutoMovieRecoveryCameraMap.createMapTangent(cameras[1]!.translation),
        );
      if (tangent === null)
        throw new Error("camera-map-chart: nonrepresentable seed differential");
      const blocks: IAutoMovieRecoveryMapJointBlock[] = [];
      let cost: number = 0,
        squared: number = 0;
      for (const landmark of points) {
        const block: (typeof blocks)[number] = {
          pointRows: [],
          cameraRows: [],
          right: [],
        };
        for (const observation of landmark.observations) {
          const view: number = observation.viewIndex;
          const projected: IAutoMovieRecoveryMapProjection | null =
            AutoMovieRecoveryCameraMap.projectMapPoint(
              cameras[view]!,
              landmark.point,
              intrinsics[view]!,
            );
          if (projected === null) return null;
          const residual: number[] = projected.pixel.map(
            (value: number, axis: number): number =>
              value - observation.pixel[axis]!,
          );
          const norm: number = Math.hypot(...residual),
            hypotenuse: number = Math.hypot(1, norm / policy.lossScalePx),
            weight: number = 1 / Math.sqrt(hypotenuse);
          cost += norm * (norm / (hypotenuse + 1));
          squared += norm * norm;
          for (let axis: number = 0; axis < 2; axis++) {
            const row: number[] = new Array<number>(cameraWidth).fill(0),
              local: number[] = projected.cameraJacobian[axis]!;
            if (view === 1) {
              for (let column: number = 0; column < 3; column++)
                row[column] = local[column]!;
              for (let column: number = 0; column < 2; column++)
                row[3 + column] = tangent[column]!.reduce(
                  (sum: number, value: number, at: number): number =>
                    sum + value * local[3 + at]!,
                  0,
                );
            } else if (view >= 2)
              for (let column: number = 0; column < 6; column++)
                row[5 + 6 * (view - 2) + column] = local[column]!;
            block.cameraRows.push(
              row.map((value: number): number => value * weight),
            );
            block.pointRows.push(
              projected.pointJacobian[axis]!.map(
                (value: number): number => value * weight,
              ),
            );
            block.right.push(-residual[axis]! * weight);
          }
        }
        blocks.push(block);
      }
      return { cost, squared, blocks };
    }
    charge(2 * observationCount * (cameraWidth + 4) + 512);
    let current: IAutoMovieRecoveryMapEvaluation | null = evaluate(
      poses,
      landmarks,
    );
    if (current === null)
      throw new Error("camera-map: nonpositive initial landmark depth");
    const initialCost: number = current.cost,
      initialSquaredError: number = current.squared;
    let damping: number = 1e-3,
      iterations: number = 0,
      acceptedSteps: number = 0,
      minimumCameraDesignRatio: number = Infinity,
      minimumPointDesignRatio: number = Infinity;
    let termination: IAutoMovieRecoveryMapJointResult["report"]["termination"] =
      "iteration-budget";
    for (; iterations < budget.maxRefinementIterations; iterations++) {
      checkpoint();
      charge(sweepWork);
      const solution: IAutoMovieRecoveryMapJointStep = AutoMovieRecoveryCameraMap.solveMapJointStep(
        current.blocks,
        policy.minimumDesignSingularRatio,
        damping,
        budget,
      );
      minimumCameraDesignRatio = Math.min(
        minimumCameraDesignRatio,
        solution.cameraDesignRatio,
      );
      minimumPointDesignRatio = Math.min(
        minimumPointDesignRatio,
        solution.minimumPointDesignRatio,
      );
      if (solution.gradient <= 1e-8) {
        termination = "gradient";
        break;
      }
      charge(256);
      const trialPoses: IAutoMovieRecoveryMapPose[] = [
        poses[0]!,
        AutoMovieRecoveryCameraMap.stepMapSeedPose(
          poses[1]!,
          AutoMovieRecoveryCameraMap.createMapTangent(poses[1]!.translation),
          solution.cameraStep.slice(0, 5),
        ),
        ...poses
          .slice(2)
          .map(
            (
              pose: IAutoMovieRecoveryMapPose,
              at: number,
            ): IAutoMovieRecoveryMapPose =>
              AutoMovieRecoveryCameraMap.stepMapPose(
                pose,
                solution.cameraStep.slice(5 + 6 * at, 11 + 6 * at),
              ),
          ),
      ];
      const trialPoints: IAutoMovieRecoveryMapLandmark[] = landmarks.map(
        (
          landmark: IAutoMovieRecoveryMapLandmark,
          at: number,
        ): IAutoMovieRecoveryMapLandmark => ({
          ...landmark,
          point: [
            landmark.point[0] + solution.pointSteps[at]![0],
            landmark.point[1] + solution.pointSteps[at]![1],
            landmark.point[2] + solution.pointSteps[at]![2],
          ],
        }),
      );
      charge(512);
      const trial: IAutoMovieRecoveryMapEvaluation | null = evaluate(
        trialPoses,
        trialPoints,
      );
      if (trial !== null && trial.cost < current.cost) {
        const decrease: number = current.cost - trial.cost;
        poses = trialPoses;
        landmarks = trialPoints;
        current = trial;
        acceptedSteps++;
        damping /= 3;
        const maximumStep: number = solution.pointSteps.reduce(
          (maximum: number, point: [number, number, number]): number =>
            Math.max(maximum, Math.hypot(...point)),
          solution.cameraStep.reduce(
            (norm: number, value: number): number => Math.hypot(norm, value),
            0,
          ),
        );
        if (maximumStep <= 1e-8) {
          termination = "step";
          iterations++;
          break;
        }
        if (decrease <= 1e-8 * Math.max(1, current.cost)) {
          termination = "cost";
          iterations++;
          break;
        }
      } else damping *= 10;
      if (damping <= 0) throw new Error("camera-map: exhausted joint damping");
    }
    return {
      poses,
      landmarks,
      report: {
        converged: termination !== "iteration-budget",
        termination,
        iterations,
        acceptedSteps,
        observationCount,
        initialCost,
        finalCost: current.cost,
        initialSquaredError,
        finalSquaredError: current.squared,
        minimumCameraDesignRatio,
        minimumPointDesignRatio,
      },
    };
  }

  /**
   * Refine an admitted sparse map under hard pixel-error limits and the
   * original robust objective. The first camera stays fixed and the seed
   * translation keeps its current admitted radius. Report whether normal pixel
   * KKT is qualified and whether another geometry gate blocked the fit. Request
   * lagged Lagrangian curvature only with SQP acceleration. The caller decides
   * whether to commit the result.
   */
  export function refineCameraMapFeasible(
    initialPoses: readonly IAutoMovieRecoveryMapPose[],
    initialLandmarks: readonly IAutoMovieRecoveryMapLandmark[],
    intrinsics: readonly (readonly number[])[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraMapBudget,
    options: IAutoMovieRecoveryFeasibleJointOptions,
    checkpoint: () => void,
    charge: (work: number) => void,
    reportCapacity?: IAutoMovieRecoveryFeasibleReportCapacity,
  ): IAutoMovieRecoveryMapJointResult {
    const lagged: boolean = options.laggedLagrangianMetric === true;
    if (lagged && options.sqpAcceleration !== true)
      throw new Error(
        "camera-curvature: lagged metric requires explicit SQP acceleration",
      );
    const {
      observations,
      cameraWidth,
      width,
      adaptive,
      agreementWork,
      retained,
      evaluationWork,
      modelWork,
      reporting,
    }: IAutoMovieRecoveryFeasibleMapReporting =
      AutoMovieRecoveryCameraMap.prepareFeasibleMapReporting(
        initialPoses,
        initialLandmarks,
        intrinsics,
        budget,
        options,
        charge,
        reportCapacity,
      );
    const curvatureAdmission: IAutoMovieRecoveryCurvatureAdmission | null = lagged
      ? AutoMovieRecoveryCameraMap.admitMapCurvature(
          cameraWidth,
          initialLandmarks.length,
          observations,
          retained,
          reporting.fitEntries,
          budget.maxLinearEntries,
          charge,
        )
      : null;
    const curvature: IAutoMovieRecoveryCurvatureReport | null =
      curvatureAdmission === null
        ? null
        : {
            eligible: curvatureAdmission.eligible,
            models: 0,
            capacity: 0,
            noSeed: 0,
            attempted: 0,
            supported: 0,
            refused: 0,
            latestReason: null,
          };
    let seed: IAutoMovieRecoveryUntiltedEstimate | null = null;
    const initial: IAutoMovieRecoveryMapState = structuredClone({
      poses: initialPoses.slice(),
      landmarks: initialLandmarks.slice(),
    });
    const charts: readonly Pick<
      IAutoMovieRecoveryCameraChartCreation.IResult,
      "matrix"
    >[] = intrinsics.map(
      (matrix: readonly number[]): (typeof charts)[number] => ({
        matrix: matrix.slice(),
      }),
    );
    let minimumPointDesignRatio: number = Infinity,
      minimumCameraDesignRatio: number = Infinity;
    let initialSquaredError: number | null = null;
    let damping: number = 1e-3;
    let currentBlocks: readonly IAutoMovieRecoveryMapJointBlock[] | null = null;
    let currentGradient: readonly number[] | null = null;
    let currentBase: IAutoMovieRecoveryMapState | null = null;
    const regularization: IAutoMovieRecoveryRegularizationReport | null = adaptive
      ? {
          initialDamping: damping,
          finalDamping: damping,
          supportedUpdates: 0,
          unsupportedUpdates: 0,
          lastUpdate: null,
        }
      : null;
    function squared(state: IAutoMovieRecoveryMapState): number {
      let total: number = 0;
      for (const landmark of state.landmarks)
        for (const observation of landmark.observations) {
          const projected: IAutoMovieRecoveryMapProjection | null =
            AutoMovieRecoveryCameraMap.projectMapPoint(
              state.poses[observation.viewIndex]!,
              landmark.point,
              intrinsics[observation.viewIndex]!,
            );
          if (projected === null)
            throw new Error("camera-feasible: final positive depth required");
          total +=
            Math.hypot(
              projected.pixel[0] - observation.pixel[0],
              projected.pixel[1] - observation.pixel[1],
            ) ** 2;
        }
      return total;
    }
    const fit: IAutoMovieRecoveryFeasibleFit<IAutoMovieRecoveryMapState> =
      AutoMovieRecoveryCameraMap.refineFeasibleState(
        {
          initial,
          evaluate: (state: IAutoMovieRecoveryMapState): number | null => {
            charge(evaluationWork);
            if (Math.abs(Math.hypot(...state.poses[1]!.translation) - 1) > 1e-10)
              return null;
            let cost: number = 0,
              square: number = 0;
            function observe(norm: number): void {
              cost +=
                norm * (norm / (Math.hypot(1, norm / policy.lossScalePx) + 1));
              square += norm * norm;
            }
            for (const landmark of state.landmarks) {
              const qualification: IAutoMovieRecoveryScenePointEvaluation =
                AutoMovieRecoveryCameraMap.evaluateScenePoint(
                  landmark.point,
                  landmark.observations,
                  state.poses,
                  charts,
                  policy,
                  observe,
                );
              if (
                !qualification.accepted ||
                qualification.acuteParallaxDegrees! <=
                  policy.minimumPointParallaxDegrees
              )
                return null;
            }
            initialSquaredError ??= square;
            return cost;
          },
          linearize: (
            state: IAutoMovieRecoveryMapState,
          ): IAutoMovieRecoveryFeasibleModel => {
            charge(modelWork);
            if (lagged) {
              charge(32);
              curvature!.models++;
            }
            const local: IAutoMovieRecoveryFeasibleMapLinearization =
              AutoMovieRecoveryCameraMap.linearizeFeasibleMap(state, intrinsics, policy);
            const solution: IAutoMovieRecoveryMapMetricFit =
              AutoMovieRecoveryCameraMap.factorMapMetric(
                local.blocks,
                policy.minimumDesignSingularRatio,
                damping,
                budget,
              );
            minimumPointDesignRatio = Math.min(
              minimumPointDesignRatio,
              solution.minimumPointDesignRatio,
            );
            minimumCameraDesignRatio = Math.min(
              minimumCameraDesignRatio,
              solution.cameraDesignRatio,
            );
            if (
              solution.minimumPointDesignRatio <=
                policy.minimumDesignSingularRatio ||
              solution.cameraDesignRatio <= policy.minimumDesignSingularRatio
            )
              throw new Error(
                "camera-feasible: strict original-rank interior required",
              );
            let metric: (typeof solution)["metric"] = solution.metric;
            let rows: IAutoMovieRecoveryFeasibleModel["rows"] | null = null;
            if (curvature !== null) {
              if (!curvatureAdmission!.eligible) {
                curvature.capacity++;
                curvature.latestReason = "capacity";
              } else if (seed === null) {
                curvature.noSeed++;
                curvature.latestReason = "no-seed";
              } else {
                charge(curvatureAdmission!.work);
                curvature.attempted++;
                const blocks: IAutoMovieRecoveryMapCurvatureBlocks | null =
                  AutoMovieRecoveryCameraMap.assembleMapCurvature(
                    state,
                    intrinsics,
                    policy,
                    seed,
                    solution,
                    damping,
                  );
                const optional: IAutoMovieRecoveryMapCurvatureFit =
                  blocks === null
                    ? {
                        metric: null,
                        rows: null,
                        reason: "local-formation",
                      }
                    : AutoMovieRecoveryCameraMap.factorMapCurvature(
                        blocks,
                        solution.cameraScales,
                        solution.pointScales,
                        local.rows,
                      );
                curvature.latestReason = optional.reason;
                if (optional.metric !== null && optional.rows !== null) {
                  metric = optional.metric;
                  rows = optional.rows;
                  curvature.supported++;
                } else curvature.refused++;
              }
            }
            if (adaptive) {
              currentBlocks = local.blocks;
              currentGradient = local.rows[0]!.values;
              currentBase = state;
            }
            return {
              rows: rows ?? local.rows.map(metric.whiten),
              physicalRows: local.rows,
              width,
              fromMetric: metric.unwhiten,
              toPhysicalCovector: metric.toPhysicalCovector,
            };
          },
          retract: (
            state: IAutoMovieRecoveryMapState,
            step: readonly number[],
          ): IAutoMovieRecoveryMapState => {
            charge(8 * (width + observations) + 256);
            return {
              poses: [
                state.poses[0]!,
                AutoMovieRecoveryCameraMap.stepMapSeedPose(
                  state.poses[1]!,
                  AutoMovieRecoveryCameraMap.createMapTangent(state.poses[1]!.translation),
                  step.slice(0, 5),
                ),
                ...state.poses
                  .slice(2)
                  .map(
                    (
                      pose: IAutoMovieRecoveryMapPose,
                      at: number,
                    ): IAutoMovieRecoveryMapPose =>
                      AutoMovieRecoveryCameraMap.stepMapPose(
                        pose,
                        step.slice(5 + 6 * at, 11 + 6 * at),
                      ),
                  ),
              ],
              landmarks: state.landmarks.map(
                (
                  landmark: IAutoMovieRecoveryMapLandmark,
                  at: number,
                ): IAutoMovieRecoveryMapLandmark => ({
                  ...landmark,
                  point: [
                    landmark.point[0] + step[cameraWidth + 3 * at]!,
                    landmark.point[1] + step[cameraWidth + 3 * at + 1]!,
                    landmark.point[2] + step[cameraWidth + 3 * at + 2]!,
                  ],
                }),
              ),
            };
          },
          constraintValues:
            options.sqpAcceleration === true
              ? (
                  state: IAutoMovieRecoveryMapState,
                  selected: readonly number[],
                ): number[] | null => {
                  charge(32 * (observations + width + selected.length));
                  if (
                    selected.some(
                      (row: number, at: number): boolean =>
                        row < 1 ||
                        row > observations ||
                        (at > 0 && row <= selected[at - 1]!),
                    )
                  )
                    throw new Error(
                      "camera-sqp: ordered original inequality rows required",
                    );
                  if (
                    Math.abs(Math.hypot(...state.poses[1]!.translation) - 1) >
                    1e-10
                  )
                    return null;
                  const values: number[] = [];
                  let row: number = 0,
                    at: number = 0;
                  for (const landmark of state.landmarks)
                    for (const observation of landmark.observations) {
                      row++;
                      if (selected[at] !== row) continue;
                      const projected: IAutoMovieRecoveryMapProjection | null =
                        AutoMovieRecoveryCameraMap.projectMapPoint(
                          state.poses[observation.viewIndex]!,
                          landmark.point,
                          intrinsics[observation.viewIndex]!,
                        );
                      if (projected === null) return null;
                      const norm: number = Math.hypot(
                        projected.pixel[0] - observation.pixel[0],
                        projected.pixel[1] - observation.pixel[1],
                      );
                      const value: number =
                        (norm / policy.maximumReprojectionErrorPx) ** 2 - 1;
                      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
                      if (value === Infinity) return null;
                      values.push(value);
                      at++;
                    }
                  if (values.length !== selected.length)
                    throw new Error(
                      "camera-sqp: unchanged original observation population required",
                    );
                  return values;
                }
              : undefined,
          requestUntiltedEstimate:
            curvatureAdmission?.eligible === true ? true : undefined,
          accepted:
            adaptive || lagged
              ? (
                  base: IAutoMovieRecoveryMapState,
                  increment: readonly number[],
                  oldCost: number,
                  newCost: number,
                  estimate?: IAutoMovieRecoveryUntiltedEstimate | null,
                ): void => {
                  if (curvatureAdmission?.eligible === true) {
                    if (estimate === undefined)
                      throw new Error(
                        "camera-curvature: explicitly requested current estimate required",
                      );
                    seed = AutoMovieRecoveryCameraMap.copyUntiltedEstimate(
                      estimate,
                      width,
                      observations + 1,
                      charge,
                    );
                  }
                  if (adaptive) {
                    charge(agreementWork);
                    if (
                      currentBase !== base ||
                      currentBlocks === null ||
                      currentGradient === null ||
                      increment.length !== width ||
                      newCost >= oldCost
                    )
                      throw new Error(
                        "camera-regularization: selected current-base actual decrease required",
                      );
                    const prediction: number | null = AutoMovieRecoveryCameraMap.predictMapDecrease(
                      currentBlocks,
                      currentGradient,
                      increment,
                    );
                    const update: NonNullable<
                      IAutoMovieRecoveryRegularizationReport["lastUpdate"]
                    > = AutoMovieRecoveryCameraMap.updateRegularization(
                      damping,
                      oldCost - newCost,
                      prediction,
                    );
                    damping = update.damping;
                    regularization!.finalDamping = damping;
                    if (update.supported) regularization!.supportedUpdates++;
                    else regularization!.unsupportedUpdates++;
                    regularization!.lastUpdate = update;
                    currentBlocks = null;
                    currentGradient = null;
                    currentBase = null;
                  }
                }
              : undefined,
        },
        budget.maxRefinementIterations,
        1e-8,
        options.directionBudget,
        checkpoint,
        charge,
        options.sqpAcceleration === true
          ? {
              maxSweeps: budget.maxSingularSweeps,
              minimumSingularRatio: policy.minimumDesignSingularRatio,
              maxEntries: options.directionBudget.maxEntries,
              maxResidentEntries: reporting.fitEntries,
              retainedEntries: curvatureAdmission?.retainedEntries ?? retained,
              maxWork: options.directionBudget.maxWork,
            }
          : undefined,
      );
    charge(evaluationWork);
    return {
      ...fit.state,
      report: {
        converged: fit.converged,
        termination: fit.termination === "kkt" ? "pixel-kkt" : fit.termination,
        iterations: fit.iterations,
        acceptedSteps: fit.acceptedSteps,
        observationCount: observations,
        initialCost: fit.initialCost,
        finalCost: fit.finalCost,
        initialSquaredError: initialSquaredError!,
        finalSquaredError: squared(fit.state),
        minimumCameraDesignRatio,
        minimumPointDesignRatio,
        feasible: AutoMovieRecoveryCameraMap.createFeasibleDiagnostics(fit),
        ...(regularization === null
          ? {}
          : { regularization: { ...regularization } }),
        ...(curvature === null ? {} : { curvature: { ...curvature } }),
      },
    };
  }

  /**
   * Solve the caller's original least-squares rows for one camera-coordinate
   * step. Supply minus residual as the right-hand side and a dimensionless
   * minimum design ratio. Damping acts in column-normalized coordinates.
   * Negative damping, unresolved original rank or a linear-budget overrun
   * throws.
   */
  export function solveMapDesign(
    design: readonly (readonly number[])[],
    right: readonly number[],
    minimumRatio: number,
    damping: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoveryMapDesignFit {
    if (damping < 0)
      throw new Error(
        "camera-map: inadmissible local design dimensions or damping",
      );
    const factor: IAutoMovieRecoveryMapDesignFactor = AutoMovieRecoveryCameraMap.factorMapDesign(
      design,
      right,
      minimumRatio,
      budget,
    );
    const width: number = factor.scales.length;
    const scales: number[] = factor.scales;
    const rows: number[][] = factor.rows;
    const solveRows: number[][] = factor.solveRows;
    const solveRight: readonly number[] = factor.solveRight;
    const rank: IAutoMovieRecoveryMapDesignFactor["rank"] = factor.rank;
    const designRatio: number = factor.designRatio;
    const options: IAutoMovieSingularMatrixBudget = {
      maxEntries: budget.maxLinearEntries,
      maxSweeps: budget.maxSingularSweeps,
      orthogonalityTolerance: 1e-12,
    };
    let gradient: number = 0;
    for (let column: number = 0; column < width; column++)
      gradient = Math.max(
        gradient,
        Math.abs(
          rows.reduce(
            (sum: number, row: number[], at: number): number =>
              sum + row[column]! * right[at]!,
            0,
          ),
        ),
      );
    const augmented: number[][] = solveRows.slice();
    if (damping > 0)
      for (let row: number = 0; row < width; row++)
        augmented.push(
          Array.from({ length: width }, (_: unknown, at: number): number =>
            at === row ? Math.sqrt(damping) : 0,
          ),
        );
    const factors: IAutoMovieSingularDecomposition =
      damping === 0
        ? rank
        : AutoMovieEngineMath.decomposeSingularMatrix(augmented, options);
    const step: number[] = new Array<number>(width).fill(0);
    for (let component: number = 0; component < width; component++) {
      const coefficient: number =
        solveRight.reduce(
          (sum: number, value: number, at: number): number =>
            sum + factors.leftColumns[component]![at]! * value,
          0,
        ) / factors.singularValues[component]!;
      for (let at: number = 0; at < width; at++)
        step[at] +=
          (coefficient * factors.rightColumns[component]![at]!) / scales[at]!;
    }
    return { step, designRatio, gradient };
  }

  /**
   * Compute a joint camera and landmark step from bounded original-design
   * blocks. Supply fixed gauge camera columns and three point columns per
   * landmark. Damping is nonnegative and cannot admit an unobservable original
   * design. Request metric retention only when the caller has separately
   * admitted its storage.
   */
  export function solveMapJointStep(
    blocks: readonly IAutoMovieRecoveryMapJointBlock[],
    minimumRatio: number,
    damping: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
    retainMetric: boolean | undefined = false,
  ): IAutoMovieRecoveryMapJointStep {
    if (damping < 0) throw new Error("camera-map: bounded joint blocks required");
    const prepared: IAutoMovieRecoveryMapJointPreparation =
      AutoMovieRecoveryCameraMap.prepareMapJointBlocks(
        blocks,
        minimumRatio,
        budget,
        true,
      );
    const cameraWidth: number = prepared.cameraWidth;
    const cameraScales: number[] = prepared.cameraScales;
    const pointScales: number[][] = prepared.pointScales;
    const minimumPointDesignRatio: number = prepared.minimumPointDesignRatio;
    const gradient: number = prepared.gradient!;
    const eliminate: IAutoMovieRecoveryMapJointPreparation["eliminate"] =
      prepared.eliminate;
    const original: IAutoMovieRecoveryMapElimination = eliminate(0);
    const qualified: IAutoMovieRecoveryMapDesignFit = AutoMovieRecoveryCameraMap.solveMapDesign(
      original.rows,
      original.right,
      minimumRatio,
      0,
      budget,
    );
    const damped: IAutoMovieRecoveryMapElimination =
      damping > 0 ? eliminate(damping) : original;
    const solution: IAutoMovieRecoveryMapDesignFit =
      damping > 0
        ? AutoMovieRecoveryCameraMap.solveMapDesign(
            damped.rows,
            damped.right,
            0,
            0,
            budget,
          )
        : qualified;
    const cameraStep: number[] = solution.step.map(
      (value: number, at: number): number => value / cameraScales[at]!,
    );
    const pointSteps: [number, number, number][] = damped.triangular.map(
      (rows: number[][], at: number): [number, number, number] => {
        const scaled: number[] = [0, 0, 0];
        for (let row: number = 2; row >= 0; row--) {
          let right: number = rows[row]![3 + cameraWidth]!;
          for (let column: number = 0; column < cameraWidth; column++)
            right -= rows[row]![3 + column]! * solution.step[column]!;
          for (let column: number = row + 1; column < 3; column++)
            right -= rows[row]![column]! * scaled[column]!;
          scaled[row] = right / rows[row]![row]!;
        }
        return [
          scaled[0]! / pointScales[at]![0]!,
          scaled[1]! / pointScales[at]![1]!,
          scaled[2]! / pointScales[at]![2]!,
        ];
      },
    );
    return {
      cameraStep,
      pointSteps,
      cameraDesignRatio: qualified.designRatio,
      minimumPointDesignRatio,
      gradient,
      ...(retainMetric
        ? {
            metric: AutoMovieRecoveryCameraMap.createMapMetric(
              damped.triangular,
              damped.rows,
              pointScales,
              cameraScales,
              budget,
            ),
          }
        : {}),
    };
  }

  /**
   * Applies a five-coordinate update to a relative pose.
   *
   * The first three coordinates are a left rotation vector in radians. The last
   * two move the translation along its supplied tangent basis. The result owns
   * a fresh row-major rotation and a unit translation. A wrong step or basis
   * count, or a collapsed translation, throws.
   */
  export function stepRelativePose(
    pose: IAutoMovieRecoveryRelativePoseStep.IPose,
    tangent: readonly (readonly [number, number, number])[],
    step: readonly number[],
  ): IAutoMovieRecoveryRelativePoseStep.IResult {
    if (step.length !== 5 || tangent.length !== 2)
      throw new Error("camera-refinement: five-coordinate step required");
    const rotation: number[] = rotateRecoveryCameraFrame(pose.rotation, step);
    const direction: AutoMovieVector3Tuple = [0, 0, 0];
    for (let at: number = 0; at < 3; at++)
      direction[at] =
        pose.translation[at]! +
        tangent[0]![at]! * step[3]! +
        tangent[1]![at]! * step[4]!;
    const norm: number = Math.hypot(...direction);
    if (norm <= 0)
      throw new Error("camera-refinement: nonrepresentable pose update");
    // A finite direction can have a length past binary64, so normalize it by its
    // largest component instead of dividing by an infinite norm.
    const translation: AutoMovieVector3Tuple =
      norm === Infinity
        ? AutoMovieEngineVector3.normalizeTuple(direction)
        : [direction[0] / norm, direction[1] / norm, direction[2] / norm];
    return { rotation, translation };
  }

  /**
   * Group current landmark support by target view for one accepted scene
   * revision. Each retained landmark needs its original linked track. Return
   * target pairs that refer back to the current landmark order; a missing track
   * throws.
   */
  export function collectSceneSupport(
    landmarks: readonly IAutoMovieRecoveryMapLandmark[],
    tracks: ReadonlyMap<number, IAutoMovieRecoveryTrackLinkage["tracks"][number]>,
    viewCount: number,
  ): IAutoMovieRecoverySceneCandidate[][] {
    const support: IAutoMovieRecoverySceneCandidate[][] = Array.from(
      { length: viewCount },
      (): IAutoMovieRecoverySceneCandidate[] => [],
    );
    for (let at: number = 0; at < landmarks.length; at++) {
      const track: IAutoMovieRecoveryTrackLinkage["tracks"][number] | undefined =
        tracks.get(landmarks[at]!.id);
      if (!track)
        throw new Error(
          "camera-scene: accepted point lacks global track identity",
        );
      for (const observation of track.observations)
        support[observation.viewIndex]!.push({ landmark: at, observation });
    }
    return support;
  }

  /**
   * Complete a detached candidate scene seeded by active views zero and one.
   * Grow admissible points and measurements, then fit the entire retained
   * component in its fixed gauge. Progress and fit observers can abort by
   * throwing. Only a qualified result supplies the caller with a commit
   * candidate.
   */
  export function completeSceneCheckpoint(
    initialPoses: readonly (IAutoMovieRecoveryMapPose | null)[],
    initialLandmarks: readonly IAutoMovieRecoveryMapLandmark[],
    tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraSceneBudget,
    work: IAutoMovieRecoverySceneWork,
    checkpoint: () => void,
    onProposal:
      | ((
          points: number,
          observations: number,
          report: IAutoMovieRecoveryMapJointFit | null,
        ) => void)
      | undefined = (): void => {},
    onTrace?:
      | ((trace: IAutoMovieRecoverySceneCheckpointTrace) => void)
      | undefined,
    feasible?: IAutoMovieRecoveryFeasibleJointOptions | undefined,
    reportCapacity?: IAutoMovieRecoveryFeasibleReportCapacity | undefined,
  ): IAutoMovieRecoverySceneCheckpoint {
    let poses: (IAutoMovieRecoveryMapPose | null)[] = initialPoses.map(
      (
        pose: IAutoMovieRecoveryMapPose | null,
      ): IAutoMovieRecoveryMapPose | null =>
        pose === null
          ? null
          : {
              rotation: pose.rotation.slice(),
              translation: [...pose.translation],
            },
    );
    const active: number[] = poses.flatMap(
      (pose: IAutoMovieRecoveryMapPose | null, at: number): number[] =>
        pose === null ? [] : [at],
    );
    const indices: Map<number, number> = new Map(
      active.map((view: number, at: number): [number, number] => [view, at]),
    );
    if (active[0] !== 0 || active[1] !== 1)
      throw new Error("camera-scene: explicit seed must anchor active component");
    const prepared: IAutoMovieRecoveryCheckpointReporting | undefined =
      feasible === undefined || reportCapacity !== undefined
        ? undefined
        : AutoMovieRecoveryCameraMap.prepareCheckpointReportCapacity(
            poses[0]!,
            budget,
            feasible,
            work,
          );
    const method: IAutoMovieRecoveryFeasibleJointOptions | undefined =
      prepared?.feasible ?? feasible;
    const reporting: IAutoMovieRecoveryFeasibleReportCapacity | undefined =
      method === undefined
        ? undefined
        : (reportCapacity ?? prepared!.reporting);
    const execution: IAutoMovieRecoveryCameraSceneBudget =
      reporting === undefined || reportCapacity !== undefined
        ? budget
        : {
            ...budget,
            maxResidentLinearEntries: reporting.sceneEntries,
          };
    let proposal: IAutoMovieRecoverySceneGrowth = AutoMovieRecoveryCameraMap.growSceneLandmarks(
      tracks,
      initialLandmarks,
      poses,
      charts,
      policy,
      execution,
      work,
      checkpoint,
    );
    let lastJoint: IAutoMovieRecoveryMapJointFit | null = null;
    let pass: number = 0;
    while (true) {
      checkpoint();
      const count: number = proposal.landmarks.reduce(
        (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
          sum + landmark.observations.length,
        0,
      );
      onProposal(proposal.landmarks.length, count, lastJoint);
      AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
        execution,
        active.length,
        count,
        proposal.landmarks.length,
      );
      AutoMovieRecoveryCameraMap.spendSceneWork(
        work,
        execution,
        "jointFits",
        1,
      );
      const compact: IAutoMovieRecoveryMapLandmark[] = proposal.landmarks.map(
        (
          landmark: IAutoMovieRecoveryMapLandmark,
        ): IAutoMovieRecoveryMapLandmark => ({
          id: landmark.id,
          point: [...landmark.point],
          observations: landmark.observations.map(
            (
              observation: IAutoMovieRecoveryMapObservation,
            ): IAutoMovieRecoveryMapObservation => ({
              ...observation,
              pixel: [...observation.pixel],
              viewIndex: indices.get(observation.viewIndex)!,
            }),
          ),
        }),
      );
      onTrace?.(
        structuredClone({
          phase: "before-joint",
          pass,
          activeViews: active,
          poses: active.map(
            (view: number): IAutoMovieRecoveryMapPose => poses[view]!,
          ),
          landmarks: compact,
          joint: null,
        }),
      );
      const refined: IAutoMovieRecoveryMapJointResult = AutoMovieRecoveryCameraMap.refineCameraMap(
        active.map((view: number): IAutoMovieRecoveryMapPose => poses[view]!),
        compact,
        active.map((view: number): number[] => charts[view]!.matrix),
        policy,
        execution,
        (): void => {
          AutoMovieRecoveryCameraMap.spendSceneWork(
            work,
            execution,
            "jointIterationAttempts",
            1,
          );
          checkpoint();
        },
        (amount: number): void =>
          AutoMovieRecoveryCameraMap.spendSceneWork(
            work,
            execution,
            "linearWork",
            amount,
          ),
        method,
        reporting,
      );
      lastJoint = refined.report;
      onTrace?.(
        structuredClone({
          phase: "after-joint",
          pass,
          activeViews: active,
          poses: refined.poses,
          landmarks: refined.landmarks,
          joint: lastJoint,
        }),
      );
      onProposal(proposal.landmarks.length, count, lastJoint);
      const nextPoses: (IAutoMovieRecoveryMapPose | null)[] = poses.map(
        (): null => null,
      );
      active.forEach((view: number, at: number): void => {
        nextPoses[view] = refined.poses[at]!;
      });
      const reasons: Set<string> = new Set();
      if (!lastJoint.converged) reasons.add("joint-not-converged");
      if (Math.abs(Math.hypot(...nextPoses[1]!.translation) - 1) > 1e-10)
        reasons.add("seed-gauge-drift");
      let maximumReprojectionErrorPx: number = 0,
        minimumPointParallaxDegrees: number = Infinity;
      const landmarks: IAutoMovieRecoverySceneLandmark[] = [];
      for (const landmark of refined.landmarks) {
        const observations: IAutoMovieRecoveryMapObservation[] =
          landmark.observations.map(
            (
              observation: IAutoMovieRecoveryMapObservation,
            ): IAutoMovieRecoveryMapObservation => ({
              ...observation,
              pixel: [...observation.pixel],
              viewIndex: active[observation.viewIndex]!,
            }),
          );
        const measured: IAutoMovieRecoveryScenePointEvaluation =
          AutoMovieRecoveryCameraMap.evaluateScenePoint(
            landmark.point,
            observations,
            nextPoses,
            charts,
            policy,
          );
        measured.reasons.forEach((reason: string): void => {
          reasons.add(reason);
        });
        if (
          !measured.accepted ||
          measured.supportingViews === null ||
          measured.acuteParallaxDegrees === null ||
          measured.maximumReprojectionPx === null
        )
          continue;
        maximumReprojectionErrorPx = Math.max(
          maximumReprojectionErrorPx,
          measured.maximumReprojectionPx,
        );
        minimumPointParallaxDegrees = Math.min(
          minimumPointParallaxDegrees,
          measured.acuteParallaxDegrees,
        );
        landmarks.push({
          id: landmark.id,
          point: [...landmark.point],
          observations,
          supportingViews: measured.supportingViews,
          acuteParallaxDegrees: measured.acuteParallaxDegrees,
        });
      }
      if (landmarks.length !== refined.landmarks.length)
        reasons.add("final-point-qualification");
      if (reasons.size > 0)
        return {
          accepted: false,
          reasons: [...reasons],
          poses: [],
          landmarks: [],
          joint: lastJoint,
          proposedLandmarks: proposal.landmarks.length,
          proposedObservations: count,
          maximumReprojectionErrorPx: null,
          minimumPointParallaxDegrees: null,
        };
      const completed: IAutoMovieRecoverySceneGrowth = AutoMovieRecoveryCameraMap.growSceneLandmarks(
        tracks,
        landmarks,
        nextPoses,
        charts,
        policy,
        execution,
        work,
        checkpoint,
      );
      if (completed.addedLandmarks === 0 && completed.addedObservations === 0)
        return {
          accepted: true,
          reasons: [],
          poses: nextPoses,
          landmarks,
          joint: lastJoint,
          proposedLandmarks: landmarks.length,
          proposedObservations: count,
          maximumReprojectionErrorPx,
          minimumPointParallaxDegrees,
        };
      poses = nextPoses;
      proposal = completed;
      pass++;
    }
  }

  /**
   * Create the observer that transfers the latest completed seed fit into the
   * refusal report target. Setup charges 32 linear visits; each before phase
   * prepays a further 64. The matching after phase accepts one completed report
   * by reference without another charge. A failed precharge leaves the prior
   * report intact.
   */
  export function createSceneSeedReportObserver(
    target: Pick<IAutoMovieRecoveryCameraSceneEstimate, "refusedSeedJoint">,
    work: IAutoMovieRecoverySceneWork,
    budget: IAutoMovieRecoveryCameraSceneBudget,
  ): RecoverySceneSeedReportObserver {
    AutoMovieRecoveryCameraMap.spendSceneWork(work, budget, "linearWork", 32);
    let pending: boolean = false;
    return (
      _points: number,
      _observations: number,
      report: IAutoMovieRecoveryMapJointFit | null,
    ): void => {
      if (!pending) {
        AutoMovieRecoveryCameraMap.spendSceneWork(
          work,
          budget,
          "linearWork",
          64,
        );
        pending = true;
        return;
      }
      if (report === null)
        throw new Error("camera-scene-report: completed seed report required");
      target.refusedSeedJoint = report;
      pending = false;
    };
  }

  /**
   * Qualify a proposed landmark in its retained camera gauge. Check positive
   * depth and maximum reprojection error in pixels for every registered
   * observation. Qualify the largest acute supporting ray angle in degrees
   * against the configured parallax threshold. Return reasons for unsupported
   * observations or deficient geometry.
   */
  export function evaluateScenePoint(
    point: readonly [number, number, number],
    observations: readonly IAutoMovieRecoveryMapObservation[],
    poses: readonly (IAutoMovieRecoveryMapPose | null)[],
    charts: readonly Pick<
      IAutoMovieRecoveryCameraChartCreation.IResult,
      "matrix"
    >[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    observe?: ((norm: number) => void) | undefined,
  ): IAutoMovieRecoveryScenePointEvaluation {
    const reasons: Set<string> = new Set();
    const directions: IAutoMovieRecoverySceneRay[] = [];
    let maximumReprojectionPx: number = 0;
    let minimumDepth: number = Infinity;
    if (
      observations.length < 2 ||
      new Set(
        observations.map(
          (observation: IAutoMovieRecoveryMapObservation): number =>
            observation.viewIndex,
        ),
      ).size !== observations.length
    )
      reasons.add("insufficient-distinct-observations");
    for (const observation of observations) {
      const pose: IAutoMovieRecoveryMapPose | null | undefined =
        poses[observation.viewIndex];
      const chart: (typeof charts)[number] | undefined =
        charts[observation.viewIndex];
      if (!pose || !chart) {
        reasons.add("unregistered-observation");
        continue;
      }
      const projected: IAutoMovieRecoveryMapProjection | null =
        AutoMovieRecoveryCameraMap.projectMapPoint(pose, point, chart.matrix);
      if (projected === null) {
        reasons.add("nonpositive-depth");
        continue;
      }
      minimumDepth = Math.min(minimumDepth, projected.depth);
      const normPx: number = Math.hypot(
        projected.pixel[0] - observation.pixel[0],
        projected.pixel[1] - observation.pixel[1],
      );
      maximumReprojectionPx = Math.max(maximumReprojectionPx, normPx);
      observe?.(normPx);
      const centre: [number, number, number] = AutoMovieEngineMatrix3.apply(
        AutoMovieEngineMatrix3.transpose(pose.rotation),
        pose.translation.map((value: number): number => -value),
      );
      const ray: number[] = point.map(
        (value: number, axis: number): number => value - centre[axis]!,
      );
      const norm: number = Math.hypot(...ray);
      if (norm <= 0) {
        reasons.add("unresolved-ray");
        continue;
      }
      directions.push({
        view: observation.viewIndex,
        unit: ray.map((value: number): number => value / norm),
      });
    }
    let angle: number = -Infinity;
    let supportingViews: [number, number] | null = null;
    for (let first: number = 0; first < directions.length; first++)
      for (let second: number = first + 1; second < directions.length; second++) {
        const a: number[] = directions[first]!.unit,
          b: number[] = directions[second]!.unit;
        const cross: number = Math.hypot(
          a[1]! * b[2]! - a[2]! * b[1]!,
          a[2]! * b[0]! - a[0]! * b[2]!,
          a[0]! * b[1]! - a[1]! * b[0]!,
        );
        const acute: number =
          (Math.atan2(
            cross,
            Math.abs(
              a.reduce(
                (sum: number, value: number, axis: number): number =>
                  sum + value * b[axis]!,
                0,
              ),
            ),
          ) *
            180) /
          Math.PI;
        if (acute > angle) {
          angle = acute;
          supportingViews = [directions[first]!.view, directions[second]!.view];
        }
      }
    if (maximumReprojectionPx > policy.maximumReprojectionErrorPx)
      reasons.add("reprojection-error");
    if (angle < policy.minimumPointParallaxDegrees)
      reasons.add("low-point-parallax");
    return {
      accepted: reasons.size === 0,
      reasons: [...reasons],
      maximumReprojectionPx:
        maximumReprojectionPx !== Infinity &&
        !reasons.has("nonpositive-depth") &&
        !reasons.has("unregistered-observation")
          ? maximumReprojectionPx
          : null,
      minimumDepth: minimumDepth !== Infinity ? minimumDepth : null,
      supportingViews,
      acuteParallaxDegrees: angle !== -Infinity ? angle : null,
    };
  }

  /**
   * Propose new landmarks and observations from the supplied registered poses.
   * Existing points receive only new positive-depth observations that meet the
   * pixel threshold. A new point must satisfy all of its available registered
   * observations. Duplicate accepted track IDs throw.
   */
  export function growSceneLandmarks(
    tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
    initial: readonly IAutoMovieRecoveryMapLandmark[],
    poses: readonly (IAutoMovieRecoveryMapPose | null)[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraSceneBudget,
    work: IAutoMovieRecoverySceneWork,
    checkpoint: () => void,
  ): IAutoMovieRecoverySceneGrowth {
    const activeCount: number = poses.reduce(
      (sum: number, pose: IAutoMovieRecoveryMapPose | null): number =>
        sum + (pose === null ? 0 : 1),
      0,
    );
    let observationCount: number = initial.reduce(
      (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
        sum + landmark.observations.length,
      0,
    );
    AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
      budget,
      activeCount,
      observationCount,
      initial.length,
    );
    const landmarks: IAutoMovieRecoveryMapLandmark[] = initial.map(
      (
        landmark: IAutoMovieRecoveryMapLandmark,
      ): IAutoMovieRecoveryMapLandmark => ({
        id: landmark.id,
        point: [...landmark.point],
        observations: landmark.observations.map(
          (
            observation: IAutoMovieRecoveryMapObservation,
          ): IAutoMovieRecoveryMapObservation => ({
            ...observation,
            pixel: [...observation.pixel],
          }),
        ),
      }),
    );
    const byId: Map<number, IAutoMovieRecoveryMapLandmark> = new Map(
      landmarks.map(
        (
          landmark: IAutoMovieRecoveryMapLandmark,
        ): [number, IAutoMovieRecoveryMapLandmark] => [landmark.id, landmark],
      ),
    );
    if (byId.size !== landmarks.length)
      throw new Error("camera-scene: duplicate accepted track identity");
    let addedLandmarks: number = 0,
      addedObservations: number = 0;
    for (const track of tracks) {
      checkpoint();
      const observations: IAutoMovieRecoveryMapObservation[] =
        track.observations.filter(
          (observation: IAutoMovieRecoveryMapObservation): boolean =>
            poses[observation.viewIndex] !== null,
        );
      const existing: IAutoMovieRecoveryMapLandmark | undefined = byId.get(
        track.id,
      );
      if (existing) {
        const retained: Set<number> = new Set(
          existing.observations.map(
            (observation: IAutoMovieRecoveryMapObservation): number =>
              observation.viewIndex,
          ),
        );
        for (const observation of observations) {
          if (retained.has(observation.viewIndex)) continue;
          const projected: IAutoMovieRecoveryMapProjection | null =
            AutoMovieRecoveryCameraMap.projectMapPoint(
              poses[observation.viewIndex]!,
              existing.point,
              charts[observation.viewIndex]!.matrix,
            );
          if (
            projected !== null &&
            Math.hypot(
              projected.pixel[0] - observation.pixel[0],
              projected.pixel[1] - observation.pixel[1],
            ) <= policy.maximumReprojectionErrorPx
          ) {
            AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
              budget,
              activeCount,
              observationCount + 1,
              landmarks.length,
            );
            existing.observations.push({
              ...observation,
              pixel: [...observation.pixel],
            });
            retained.add(observation.viewIndex);
            addedObservations++;
            observationCount++;
          }
        }
        continue;
      }
      if (observations.length < 2) continue;
      // Original rows, rotated/left columns, right bases and point/ray scratch
      // require fewer than 64k+128 scalar slots for this four-column design.
      AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
        budget,
        activeCount,
        observationCount,
        landmarks.length,
        64 * observations.length + 128,
      );
      AutoMovieRecoveryCameraMap.spendSceneWork(
        work,
        budget,
        "triangulations",
        1,
      );
      AutoMovieRecoveryCameraMap.spendSceneWork(
        work,
        budget,
        "linearWork",
        (2 * observations.length + 4) * 16 * (budget.maxSingularSweeps + 1) +
          observations.length * observations.length,
      );
      const candidate: IAutoMovieRecoverySceneTriangulation =
        AutoMovieRecoveryTrackLineage.triangulateSceneTrack(
          observations,
          poses,
          charts,
          policy,
          budget,
        );
      if (candidate.point === null) {
        work.triangulationRefusals++;
        continue;
      }
      AutoMovieRecoveryCameraMap.assertSceneLinearRetention(
        budget,
        activeCount,
        observationCount + observations.length,
        landmarks.length + 1,
      );
      const landmark: IAutoMovieRecoveryMapLandmark = {
        id: track.id,
        point: candidate.point,
        observations: observations.map(
          (
            observation: IAutoMovieRecoveryMapObservation,
          ): IAutoMovieRecoveryMapObservation => ({
            ...observation,
            pixel: [...observation.pixel],
          }),
        ),
      };
      landmarks.push(landmark);
      byId.set(track.id, landmark);
      addedLandmarks++;
      addedObservations += observations.length;
      observationCount += observations.length;
    }
    const count: number = landmarks.reduce(
      (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
        sum + landmark.observations.length,
      0,
    );
    if (landmarks.length > budget.maxTracks || count > budget.maxObservations)
      throw new Error(
        "camera-scene: proposed retained support exceeds admitted limits",
      );
    return { landmarks, addedLandmarks, addedObservations };
  }

  /**
   * Factor the original-design inverse metric for a gauge-fixed camera and
   * point population. Supply nonnegative damping and the original rank floor.
   * Return metric actions in the input's camera-first physical coordinate
   * order. Unresolved original rank or insufficient capacity throws.
   */
  export function factorMapMetric(
    blocks: readonly IAutoMovieRecoveryMapJointBlock[],
    minimumRatio: number,
    damping: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoveryMapMetricFit {
    if (damping < 0) throw new Error("camera-map: bounded joint blocks required");
    const prepared: IAutoMovieRecoveryMapJointPreparation =
      AutoMovieRecoveryCameraMap.prepareMapJointBlocks(
        blocks,
        minimumRatio,
        budget,
        false,
      );
    const original: IAutoMovieRecoveryMapElimination = prepared.eliminate(0);
    const cameraDesignRatio: number = AutoMovieRecoveryCameraMap.factorMapDesign(
      original.rows,
      original.right,
      minimumRatio,
      budget,
    ).designRatio;
    const damped: IAutoMovieRecoveryMapElimination =
      damping > 0 ? prepared.eliminate(damping) : original;
    return {
      cameraDesignRatio,
      minimumPointDesignRatio: prepared.minimumPointDesignRatio,
      cameraScales: prepared.cameraScales,
      pointScales: prepared.pointScales,
      metric: AutoMovieRecoveryCameraMap.createMapMetric(
        damped.triangular,
        damped.rows,
        prepared.pointScales,
        prepared.cameraScales,
        budget,
      ),
    };
  }

  /**
   * Try the nominal physical blend of the untilted and tilted steps. If it
   * violates an original row, try a larger weight supported by all rows and
   * return the resulting step or a refusal. Use the objective descent and each
   * original constraint offset in the caller's chart.
   */
  export function mixFeasibleSqpStep(
    rows: readonly IAutoMovieSimplexAtom[],
    sqp: readonly number[],
    tilted: readonly number[],
    nominal: number,
  ): IAutoMovieRecoverySqpMix {
    /*
     * Try nominal physical mixing, then one original-row-supported coefficient. The
     * numerical branch is not the ideal cubic-rate mixture. Its operation- scaled
     * margin chooses a new vector, never an allowance on that vector's rows.
     */
    const result: IAutoMovieRecoverySqpMix = {
      step: null,
      weight: nominal,
      numericalAttempted: false,
      numericalSupported: false,
    };
    function candidate(weight: number): number[] | null {
      const step: number[] = sqp.map(
        (value: number, at: number): number =>
          (1 - weight) * value + weight * tilted[at]!,
      );
      if (step.some(overflowed)) return null;
      for (let at: number = 0; at < rows.length; at++) {
        const row: IAutoMovieSimplexAtom = rows[at]!;
        let slope: number = 0;
        for (let entry: number = 0; entry < row.indices.length; entry++)
          slope += row.values[entry]! * step[row.indices[entry]!]!;
        if (
          overflowed(slope) ||
          (at === 0
            ? slope >= 0
            : slope > row.offset || (row.offset === 0 && slope >= 0))
        )
          return null;
      }
      return step;
    }
    result.step = candidate(nominal);
    if (result.step !== null) return result;
    result.numericalAttempted = true;
    let lower: number = nominal,
      upper: number = 1;
    for (const row of rows) {
      let first: number = -row.offset,
        second: number = -row.offset;
      let magnitude: number = 2 * Math.abs(row.offset);
      for (let entry: number = 0; entry < row.indices.length; entry++) {
        const a: number = row.values[entry]! * sqp[row.indices[entry]!]!;
        const b: number = row.values[entry]! * tilted[row.indices[entry]!]!;
        first += a;
        second += b;
        magnitude = AutoMovieEngineMath.adjacentFloat64(
          magnitude + Math.abs(a) + Math.abs(b),
          true,
        );
      }
      const operations: number = 4 * row.indices.length + 16;
      const product: number = operations * (Number.EPSILON / 2);
      const gamma: number = AutoMovieEngineMath.adjacentFloat64(
        product / AutoMovieEngineMath.adjacentFloat64(1 - product, false),
        true,
      );
      const margin: number = AutoMovieEngineMath.adjacentFloat64(
        gamma * magnitude + operations * Number.MIN_VALUE,
        true,
      );
      const difference: number = second - first;
      if ([first, second, margin, difference].some(overflowed) || product >= 1)
        return result;
      if (difference < 0) {
        if (first > -margin)
          lower = Math.max(
            lower,
            AutoMovieEngineMath.adjacentFloat64(
              (first + margin) / -difference,
              true,
            ),
          );
      } else if (difference > 0)
        upper = Math.min(
          upper,
          AutoMovieEngineMath.adjacentFloat64(
            (-margin - first) / difference,
            false,
          ),
        );
      else if (first > -margin) return result;
    }
    if (lower <= nominal || lower >= 1 || lower > upper) return result;
    result.weight = lower;
    result.step = candidate(lower);
    result.numericalSupported = result.step !== null;
    return result;
  }

  /**
   * Check whether requested curvature scratch and retained factors fit
   * simultaneously in the declared resident-entry and linear-work bounds.
   * Return the eligible population size or the fixed fallback and calculated
   * work. Malformed dimensions or ceilings throw before requesting a curvature
   * fit.
   */
  export function admitMapCurvature(
    cameraWidth: number,
    points: number,
    observations: number,
    baseRetained: number,
    maxResidentEntries: number,
    maxLinearEntries: number,
    charge: (work: number) => void,
  ): IAutoMovieRecoveryCurvatureAdmission {
    charge(512);
    if (
      baseRetained < 1 ||
      maxResidentEntries < 1 ||
      baseRetained + 256 > maxResidentEntries
    )
      throw new Error("camera-curvature: bounded requested metadata required");
    if (
      ![
        cameraWidth,
        points,
        observations,
        baseRetained,
        maxResidentEntries,
        maxLinearEntries,
      ].every((value: number): boolean => value > 0)
    )
      throw new Error("camera-curvature: positive safe fit bounds required");
    const width: number = cameraWidth + 3 * points;
    const coefficients: number = width + observations * (cameraWidth + 3);
    const seed: number = 4 * observations + 256;
    const optional: number =
      8 *
        (cameraWidth ** 2 +
          3 * points * cameraWidth +
          9 * points +
          coefficients +
          width +
          observations +
          1) +
      8192;
    const fixed: number = baseRetained + 256;
    const complete: number = fixed + seed + optional;
    const work: number =
      131072 * (observations + 1) +
      128 *
        (points * cameraWidth ** 2 +
          cameraWidth ** 3 +
          observations * cameraWidth ** 2 +
          points * cameraWidth +
          cameraWidth ** 2 +
          width +
          observations +
          1);
    if (
      ![width, coefficients, seed, optional, fixed, complete, work].every(
        (value: number): boolean => value > 0,
      ) ||
      fixed > maxResidentEntries
    )
      throw new Error("camera-curvature: bounded requested metadata required");
    const eligible: boolean =
      complete <= maxResidentEntries && optional <= maxLinearEntries;
    return { eligible, retainedEntries: eligible ? complete : fixed, work };
  }

  /**
   * Assemble the lagged fixed-dual curvature blocks in the original-design
   * scaled coordinates. Supply the retained point population and the qualified
   * prior row multipliers. A nonrepresentable local second derivative returns
   * `null`; mismatched diagnostics or row addresses throw.
   */
  export function assembleMapCurvature(
    state: IAutoMovieRecoveryMapState,
    intrinsics: readonly (readonly number[])[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    seed: IAutoMovieRecoveryUntiltedEstimate,
    scales: IAutoMovieRecoveryMapMetricScales,
    damping: number,
  ): IAutoMovieRecoveryMapCurvatureBlocks | null {
    const cameraWidth: number = scales.cameraScales.length;
    if (
      cameraWidth !== 6 * state.poses.length - 7 ||
      scales.pointScales.length !== state.landmarks.length ||
      seed.width !== cameraWidth + 3 * state.landmarks.length ||
      damping < 0
    )
      throw new Error(
        "camera-curvature: matching current scales and original population required",
      );
    validateRecoveryMapMetricScales(scales.cameraScales, scales.pointScales);
    const camera: number[][] = Array.from(
      { length: cameraWidth },
      (_: unknown, axis: number): number[] =>
        Array.from(
          { length: cameraWidth },
          (_: unknown, other: number): number => (axis === other ? damping : 0),
        ),
    );
    const points: number[][][] = Array.from(
      { length: state.landmarks.length },
      (): number[][] =>
        Array.from({ length: 3 }, (_: unknown, axis: number): number[] =>
          Array.from(
            { length: cameraWidth + 3 },
            (_: unknown, other: number): number => (axis === other ? damping : 0),
          ),
        ),
    );
    const tangent: [number, number, number][] = AutoMovieRecoveryCameraMap.createMapTangent(
      state.poses[1]!.translation,
    );
    let row: number = 0,
      selected: number = 0;
    for (let point: number = 0; point < state.landmarks.length; point++) {
      const landmark: (typeof state.landmarks)[number] = state.landmarks[point]!;
      for (const observation of landmark.observations) {
        row++;
        const lambda: number =
          seed.selected[selected] === row ? seed.multipliers[selected++]! : 0;
        const view: number = observation.viewIndex;
        const local: IAutoMovieRecoveryMapLocalCurvature | null =
          AutoMovieRecoveryCameraMap.differentiateMapProjection(
            state.poses[view]!,
            landmark.point,
            intrinsics[view]!,
            view === 0 ? [] : view === 1 ? tangent : null,
          );
        if (local === null) return null;
        const count: number = local.jacobian[0]!.length - 3;
        const start: number = view === 1 ? 0 : 5 + 6 * (view - 2);
        const residual: number[] = [
          local.pixel[0] - observation.pixel[0],
          local.pixel[1] - observation.pixel[1],
        ];
        const h: number = Math.hypot(
          1,
          Math.hypot(...residual) / policy.lossScalePx,
        );
        const inverse: number = 1 / h;
        const disk: number =
          (2 * lambda) /
          policy.maximumReprojectionErrorPx /
          policy.maximumReprojectionErrorPx;
        const robust: number =
          (inverse / policy.lossScalePx / policy.lossScalePx) * inverse * inverse;
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (h === Infinity || disk === Infinity || robust === Infinity)
          return null;
        for (let axis: number = 0; axis < count + 3; axis++)
          for (let other: number = axis; other < count + 3; other++) {
            let value: number = 0,
              firstResidual: number = 0,
              secondResidual: number = 0;
            for (let pixelAxis: number = 0; pixelAxis < 2; pixelAxis++) {
              const first: number = local.jacobian[pixelAxis]![axis]!;
              const second: number = local.jacobian[pixelAxis]![other]!;
              value +=
                (inverse + disk) * first * second +
                (inverse + disk) *
                  residual[pixelAxis]! *
                  local.hessians[pixelAxis]![axis]![other]!;
              firstResidual += residual[pixelAxis]! * first;
              secondResidual += residual[pixelAxis]! * second;
            }
            value -= robust * firstResidual * secondResidual;
            const firstScale: number =
              axis < count
                ? scales.cameraScales[start + axis]!
                : scales.pointScales[point]![axis - count]!;
            const secondScale: number =
              other < count
                ? scales.cameraScales[start + other]!
                : scales.pointScales[point]![other - count]!;
            value = value / firstScale / secondScale;
            // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
            if (Math.abs(value) === Infinity) return null;
            let total: number;
            if (other < count)
              total = camera[start + axis]![start + other]! += value;
            else if (axis < count)
              total = points[point]![other - count]![3 + start + axis]! += value;
            else total = points[point]![axis - count]![other - count]! += value;
            // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
            if (Math.abs(total) === Infinity) return null;
          }
      }
    }
    if (row + 1 !== seed.rowCount || selected !== seed.selected.length)
      throw new Error(
        "camera-curvature: unchanged original row identity required",
      );
    return { camera, points };
  }

  /**
   * Check scalar slots for the retained joint design and optional transient
   * work. Require at least two cameras and nonnegative safe integer counts and
   * capacity. Equality fits. Malformed or oversized totals throw
   * `RecoverySceneBudget` before allocating the design.
   */
  export function assertSceneLinearRetention(
    budget: IAutoMovieRecoveryCameraSceneBudget,
    cameras: number,
    observations: number,
    landmarks: number,
    transientEntries: number = 0,
  ): void {
    const width: number = 6 * cameras - 7;
    const slots: number =
      16 * observations * (width + 4) +
      16 * width * width +
      12 * landmarks * (width + 4) +
      transientEntries +
      64;
    if (
      cameras < 2 ||
      [
        cameras,
        observations,
        landmarks,
        transientEntries,
        slots,
        budget.maxResidentLinearEntries,
      ].some((value: number): boolean => value < 0) ||
      slots > budget.maxResidentLinearEntries
    ) {
      const error: Error = new Error(
        "camera-scene-budget: retained linear scalar slots exhausted",
      );
      error.name = "RecoverySceneBudget";
      throw error;
    }
  }

  /**
   * Copy the fixed diagnostic fields of a completed constrained fit into an
   * owned JSON-safe report. Preserve unavailable fields as null. Represent each
   * computed nonfinite value with its own string sentinel.
   */
  export function createFeasibleDiagnostics(
    fit: IAutoMovieRecoveryFeasibleFit<unknown>,
  ): IAutoMovieRecoveryFeasibleDiagnostics {
    const direction: typeof fit.lastDirection = fit.lastDirection;
    const sqp: typeof fit.lastSqp = fit.lastSqp;
    const tightening: NonNullable<typeof fit.lastSqp>["correctionTightening"] =
      sqp?.correctionTightening ?? null;
    const trials: typeof fit.trials = fit.trials;
    return {
      tolerance: fit.tolerance,
      objectiveMultiplier:
        fit.objectiveMultiplier === null
          ? null
          : AutoMovieRecoveryObservation.encodeDiagnosticNumber(fit.objectiveMultiplier),
      stationarity:
        fit.stationarity === null
          ? null
          : AutoMovieRecoveryObservation.encodeDiagnosticNumber(fit.stationarity),
      stationarityScale:
        fit.stationarityScale === null
          ? null
          : AutoMovieRecoveryObservation.encodeDiagnosticNumber(fit.stationarityScale),
      complementarity:
        fit.complementarity === null
          ? null
          : AutoMovieRecoveryObservation.encodeDiagnosticNumber(fit.complementarity),
      normalKktQualified: fit.normalKktQualified,
      directionWork: AutoMovieRecoveryObservation.encodeDiagnosticNumber(fit.directionWork),
      lastDirection:
        direction === null
          ? null
          : {
              termination: direction.termination,
              gamma: AutoMovieRecoveryObservation.encodeDiagnosticNumber(direction.gamma),
              objective: AutoMovieRecoveryObservation.encodeDiagnosticNumber(direction.objective),
              gap: AutoMovieRecoveryObservation.encodeDiagnosticNumber(direction.gap),
              maximumViolation: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.maximumViolation,
              ),
              complementarity: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.complementarity,
              ),
              arithmeticAllowance: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.arithmeticAllowance,
              ),
              simplexResidual: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.simplexResidual,
              ),
              stationarityResidual: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.stationarityResidual,
              ),
              stationarityAllowance: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.stationarityAllowance,
              ),
              returnedRowsQualified: direction.returnedRowsQualified,
              reconstructionRowsQualified: direction.reconstructionRowsQualified,
              aggregateAllowance: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.aggregateAllowance,
              ),
              minimumPriceAllowance: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.minimumPriceAllowance,
              ),
              gapAllowance: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.gapAllowance,
              ),
              gapUpperBound: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                direction.gapUpperBound,
              ),
              exactGapTargetMet: direction.exactGapTargetMet,
              roundoffLimited: direction.roundoffLimited,
              certified: direction.certified,
              iterations: AutoMovieRecoveryObservation.encodeDiagnosticNumber(direction.iterations),
              work: AutoMovieRecoveryObservation.encodeDiagnosticNumber(direction.work),
            },
      lastSqp:
        sqp === null
          ? null
          : {
              qualified: sqp.qualified,
              reason: sqp.reason,
              selectedRows: AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.selectedRows),
              coordinates: AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.coordinates),
              designRatio:
                sqp.designRatio === null
                  ? null
                  : AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.designRatio),
              maximumViolation:
                sqp.maximumViolation === null
                  ? null
                  : AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.maximumViolation),
              equalityResidual:
                sqp.equalityResidual === null
                  ? null
                  : AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.equalityResidual),
              stationarityResidual:
                sqp.stationarityResidual === null
                  ? null
                  : AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.stationarityResidual),
              stationarityScale:
                sqp.stationarityScale === null
                  ? null
                  : AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.stationarityScale),
              equalityBeforeRefinement:
                sqp.equalityBeforeRefinement === null
                  ? null
                  : AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.equalityBeforeRefinement),
              refinementAttempted: sqp.refinementAttempted,
              nominalMixWeight:
                sqp.nominalMixWeight === null
                  ? null
                  : AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.nominalMixWeight),
              numericalMixAttempted: sqp.numericalMixAttempted,
              numericalMixSupported: sqp.numericalMixSupported,
              mixWeight:
                sqp.mixWeight === null
                  ? null
                  : AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.mixWeight),
              correctionAttempted: sqp.correctionAttempted,
              correctionSupported: sqp.correctionSupported,
              correctionTightening:
                tightening === null
                  ? null
                  : {
                      ceiling:
                        tightening.ceiling === null
                          ? null
                          : AutoMovieRecoveryObservation.encodeDiagnosticNumber(tightening.ceiling),
                      value:
                        tightening.value === null
                          ? null
                          : AutoMovieRecoveryObservation.encodeDiagnosticNumber(tightening.value),
                      descent:
                        tightening.descent === null
                          ? null
                          : AutoMovieRecoveryObservation.encodeDiagnosticNumber(tightening.descent),
                      multiplierPrice:
                        tightening.multiplierPrice === null
                          ? null
                          : AutoMovieRecoveryObservation.encodeDiagnosticNumber(
                              tightening.multiplierPrice,
                            ),
                      reason: tightening.reason,
                    },
              correctionFailure: sqp.correctionFailure,
              work: AutoMovieRecoveryObservation.encodeDiagnosticNumber(sqp.work),
            },
      trials: {
        baseline: AutoMovieRecoveryObservation.encodeDiagnosticNumber(trials.baseline),
        nominal: AutoMovieRecoveryObservation.encodeDiagnosticNumber(trials.nominal),
        numerical: AutoMovieRecoveryObservation.encodeDiagnosticNumber(trials.numerical),
        corrected: AutoMovieRecoveryObservation.encodeDiagnosticNumber(trials.corrected),
        half: AutoMovieRecoveryObservation.encodeDiagnosticNumber(trials.half),
        qualifiedUnselected: AutoMovieRecoveryObservation.encodeDiagnosticNumber(
          trials.qualifiedUnselected,
        ),
        infeasible: AutoMovieRecoveryObservation.encodeDiagnosticNumber(trials.infeasible),
        nondecreasing: AutoMovieRecoveryObservation.encodeDiagnosticNumber(trials.nondecreasing),
        armijo: AutoMovieRecoveryObservation.encodeDiagnosticNumber(trials.armijo),
        lastFailure: trials.lastFailure,
        work: AutoMovieRecoveryObservation.encodeDiagnosticNumber(trials.work),
      },
    };
  }

  /**
   * Try an affine-QP direction and at most one same-base curvature correction
   * using an admitted feasible model. Positive baseline weights nominate the
   * working set. Every original row and the physical stationarity checks still
   * qualify the result. When auxiliary resources, covector actions or a gate
   * are unresolved, the receipt names the limiting reason.
   */
  export function createFeasibleSqpArc(
    model: IAutoMovieRecoveryFeasibleModel,
    weights: readonly number[],
    tilted: readonly number[],
    tolerance: number,
    options: IAutoMovieRecoverySqpOptions,
    charge: (work: number) => void,
  ): IAutoMovieRecoverySqpArc {
    const n: number = model.width,
      m: number = model.rows.length;
    const result: IAutoMovieRecoverySqpArc = {
      step: null,
      sqpStep: null,
      multipliers: [],
      selected: [],
      correct: null,
      report: {
        qualified: false,
        reason: "unsupported",
        selectedRows: 0,
        coordinates: 0,
        designRatio: null,
        maximumViolation: null,
        equalityResidual: null,
        stationarityResidual: null,
        stationarityScale: null,
        mixWeight: null,
        equalityBeforeRefinement: null,
        refinementAttempted: false,
        nominalMixWeight: null,
        numericalMixAttempted: false,
        numericalMixSupported: false,
        correctionAttempted: false,
        correctionSupported: false,
        correctionTightening: null,
        correctionFailure: null,
        work: 0,
      },
    };
    function fail(reason: string): IAutoMovieRecoverySqpArc {
      result.report.reason = reason;
      result.step = null;
      result.correct = null;
      return result;
    }
    if (
      n < 1 ||
      n > 0x7fffffff ||
      m < 1 ||
      model.physicalRows.length !== m ||
      weights.length !== m ||
      tilted.length !== n ||
      tolerance <= 0 ||
      tolerance >= 1 ||
      ![options.maxSweeps, options.maxEntries, options.maxResidentEntries].every(
        (value: number): boolean => value > 0,
      ) ||
      ![options.retainedEntries, options.maxWork].every(
        (value: number): boolean => value >= 0,
      ) ||
      options.minimumSingularRatio <= 0 ||
      options.minimumSingularRatio >= 1
    )
      throw new Error("camera-sqp: bounded current model and options required");
    if (model.toPhysicalCovector === undefined)
      return fail("covector-action-unavailable");
    function length(values: readonly number[]): number {
      let value: number = 0;
      for (const entry of values) value = Math.hypot(value, entry);
      return value;
    }
    function spend(amount: number): boolean {
      if (amount < 0 || amount > options.maxWork - result.report.work)
        return false;
      charge(amount);
      result.report.work += amount;
      return true;
    }
    if (!spend(8 * m)) return fail("auxiliary-work-unavailable");
    let Z: number = 0,
      physicalZ: number = 0,
      H: number = 0;
    for (let at: number = 0; at < m; at++) {
      Z += model.rows[at]!.indices.length;
      physicalZ += model.physicalRows[at]!.indices.length;
      if (weights[at]! < 0)
        throw new Error("camera-sqp: nonnegative baseline weights required");
      if (at > 0 && weights[at]! > 0) H++;
    }
    result.report.selectedRows = H;
    const base: number = 2 * (Z + physicalZ) + 3 * m + 2 * n + 128;
    const initialExtra: number = 32 * n + 16 * m + 1024;
    if (
      base + initialExtra > options.maxEntries ||
      options.retainedEntries + initialExtra > options.maxResidentEntries
    )
      return fail("auxiliary-capacity-unavailable");
    if (!spend(16 * (Z + physicalZ + n + m)))
      return fail("auxiliary-work-unavailable");
    const map: Int32Array = new Int32Array(n).fill(-1);
    const c: number[] = new Array<number>(n).fill(0);
    const coordinates: number[] = [];
    for (let at: number = 0; at < m; at++) {
      const row: IAutoMovieSimplexAtom = model.rows[at]!;
      if (
        row.indices.length !== row.values.length ||
        row.offset !== model.physicalRows[at]!.offset ||
        row.offset < 0 ||
        (at === 0 && row.offset !== 0)
      )
        throw new Error(
          "camera-sqp: identical feasible original offsets required",
        );
      if (at > 0 && weights[at]! > 0) result.selected.push(at);
      for (let entry: number = 0; entry < row.indices.length; entry++) {
        const axis: number = row.indices[entry]!,
          value: number = row.values[entry]!;
        if (axis < 0 || axis >= n)
          throw new Error("camera-sqp: admitted coordinates required");
        if (at === 0) c[axis] = value;
        else if (weights[at]! > 0 && value !== 0) map[axis] = -2;
      }
    }
    for (let axis: number = 0; axis < n; axis++)
      if (map[axis] === -2) {
        map[axis] = coordinates.length;
        coordinates.push(axis);
      }
    const q: number = coordinates.length;
    result.report.coordinates = q;
    if (H > q) return fail("working-rows-dependent-or-wide");
    const extra: number = initialExtra + 3 * q * H + 2 * H * H + 32 * H;
    const reserve: number =
      192 * options.maxSweeps * (q + H) * H * H +
      256 * q * H * H +
      1024 * (Z + physicalZ + n + m + H * H) +
      512 * n * n +
      8192;
    if (
      base + extra > options.maxEntries ||
      options.retainedEntries + extra > options.maxResidentEntries ||
      q * H > options.maxEntries ||
      H * H > options.maxEntries
    )
      return fail("auxiliary-capacity-unavailable");
    if (!spend(reserve)) return fail("auxiliary-work-unavailable");
    let factor: IAutoMovieSingularDecomposition | null = null;
    const z: number[] = c.map((value: number): number => -value);
    const lambda: number[] = new Array<number>(H).fill(0);
    if (H > 0) {
      const transpose: number[][] = Array.from({ length: q }, (): number[] =>
        new Array<number>(H).fill(0),
      );
      const right: number[] = [];
      for (let column: number = 0; column < H; column++) {
        const row: IAutoMovieSimplexAtom = model.rows[result.selected[column]!]!;
        let value: number = row.offset;
        for (let entry: number = 0; entry < row.indices.length; entry++) {
          const axis: number = row.indices[entry]!,
            coefficient: number = row.values[entry]!;
          value += coefficient * c[axis]!;
          if (coefficient !== 0) transpose[map[axis]!]![column] = coefficient;
        }
        right.push(value);
      }
      try {
        factor = AutoMovieEngineMath.decomposeSingularMatrix(transpose, {
          maxEntries: options.maxEntries,
          maxSweeps: options.maxSweeps,
          orthogonalityTolerance: 1e-12,
        });
      } catch (error: unknown) {
        if (
          error instanceof Error &&
          error.message.startsWith("singular-matrix:")
        )
          return fail("working-factor-unresolved");
        throw error;
      }
      const largest: number = factor.singularValues[0]!;
      const ratio: number = factor.singularValues[H - 1]! / largest;
      result.report.designRatio = largest > 0 ? ratio : null;
      if (
        largest <= 0 ||
        factor.numericalRank !== H ||
        ratio <= options.minimumSingularRatio
      )
        return fail("working-rank-unresolved");
      for (let k: number = 0; k < H; k++) {
        let projection: number = 0;
        for (let at: number = 0; at < H; at++)
          projection += factor.rightColumns[k]![at]! * right[at]!;
        const amount: number = projection / factor.singularValues[k]!;
        for (let at: number = 0; at < q; at++)
          z[coordinates[at]!]! += factor.leftColumns[k]![at]! * amount;
      }
    }
    let physical: number[] = model.fromMetric(z);
    if (physical.length !== n)
      throw new Error("camera-sqp: physical metric action changed coordinates");
    function equalityRight(step: readonly number[]): number[] {
      return result.selected.map((at: number): number => {
        const row: IAutoMovieSimplexAtom = model.physicalRows[at]!;
        let value: number = row.offset;
        for (let entry: number = 0; entry < row.indices.length; entry++)
          value -= row.values[entry]! * step[row.indices[entry]!]!;
        return value;
      });
    }
    const beforeRight: number[] = equalityRight(physical);
    const beforeError: number = beforeRight.reduce(
      (maximum: number, value: number): number =>
        Math.max(maximum, Math.abs(value)),
      0,
    );
    result.report.equalityBeforeRefinement = beforeError;
    if (factor !== null && beforeError > 0) {
      result.report.refinementAttempted = true;
      const adjustment: number[] = new Array<number>(n).fill(0);
      for (let k: number = 0; k < H; k++) {
        let projection: number = 0;
        for (let at: number = 0; at < H; at++)
          projection += factor.rightColumns[k]![at]! * beforeRight[at]!;
        const amount: number = projection / factor.singularValues[k]!;
        for (let at: number = 0; at < q; at++)
          adjustment[coordinates[at]!]! += factor.leftColumns[k]![at]! * amount;
      }
      for (let at: number = 0; at < n; at++) z[at]! += adjustment[at]!;
      physical = model.fromMetric(z);
      if (physical.length !== n)
        throw new Error("camera-sqp: physical metric action changed coordinates");
      const afterRight: number[] = equalityRight(physical);
      const afterError: number = afterRight.reduce(
        (maximum: number, value: number): number =>
          Math.max(maximum, Math.abs(value)),
        0,
      );
      if (afterError >= beforeError)
        return fail("working-equality-refinement-unresolved");
    }
    if (factor !== null)
      for (let k: number = 0; k < H; k++) {
        let projection: number = 0;
        for (let at: number = 0; at < q; at++)
          projection +=
            factor.leftColumns[k]![at]! *
            (z[coordinates[at]!]! + c[coordinates[at]!]!);
        const amount: number = -projection / factor.singularValues[k]!;
        for (let at: number = 0; at < H; at++)
          lambda[at]! += factor.rightColumns[k]![at]! * amount;
      }
    if (!lambda.every((value: number): boolean => value >= 0))
      return fail("working-dual-or-step-unresolved");
    const stationarity: number[] = model.toPhysicalCovector(z);
    if (physical.length !== n || stationarity.length !== n)
      throw new Error("camera-sqp: physical metric action changed coordinates");
    let equality: number = 0,
      violation: number = 0,
      scale: number = 1,
      selectedAt: number = 0;
    for (let at: number = 0; at < m; at++) {
      const row: IAutoMovieSimplexAtom = model.physicalRows[at]!;
      const selected: boolean = at > 0 && result.selected[selectedAt] === at;
      const multiplier: number =
        at === 0 ? 1 : selected ? lambda[selectedAt++]! : 0;
      let value: number = -row.offset;
      for (let entry: number = 0; entry < row.indices.length; entry++) {
        const axis: number = row.indices[entry]!,
          coefficient: number = row.values[entry]!;
        value += coefficient * physical[axis]!;
        stationarity[axis]! += multiplier * coefficient;
        // An overflowing dot would turn to NaN on its next opposite term.
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (
          Math.abs(value) === Infinity ||
          Math.abs(stationarity[axis]) === Infinity
        )
          return fail("full-affine-qp-unqualified");
        if (at === 0) scale = Math.max(scale, Math.abs(coefficient));
      }
      if (at > 0) {
        violation = Math.max(violation, value);
        if (selected) equality = Math.max(equality, Math.abs(value));
      }
    }
    const residual: number = stationarity.reduce(
      (maximum: number, value: number): number =>
        Math.max(maximum, Math.abs(value)),
      0,
    );
    Object.assign(result.report, {
      maximumViolation: violation,
      equalityResidual: equality,
      stationarityResidual: residual,
      stationarityScale: scale,
    });
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      [residual, violation, equality, scale].some(
        (value: number): boolean => Math.abs(value) === Infinity,
      ) ||
      violation > tolerance ||
      equality > tolerance ||
      residual > tolerance * scale
    )
      return fail("full-affine-qp-unqualified");
    result.report.qualified = true;
    result.sqpStep = physical;
    result.multipliers = lambda;
    const norm: number = length(physical),
      weight: number = Math.min(1, norm * norm);
    result.report.mixWeight = weight;
    result.report.nominalMixWeight = weight;
    if (weight <= 0 || weight >= 1)
      return fail(
        weight === 1 ? "baseline-weight-one" : "zero-or-unresolved-sqp-norm",
      );
    const mixture: IAutoMovieRecoverySqpMix = AutoMovieRecoveryCameraMap.mixFeasibleSqpStep(
      model.physicalRows,
      physical,
      tilted,
      weight,
    );
    Object.assign(result.report, {
      mixWeight: mixture.weight,
      numericalMixAttempted: mixture.numericalAttempted,
      numericalMixSupported: mixture.numericalSupported,
    });
    if (mixture.step === null) return fail("mixed-affine-descent-unresolved");
    const mixed: number[] = mixture.step;
    result.step = mixed;
    result.report.reason = mixture.numericalSupported
      ? "full-affine-qp-numerical-mixture"
      : "full-affine-qp-mixed";
    if (factor === null) return result;
    const retainedFactor: NonNullable<typeof factor> = factor;
    const mixedNorm: number = length(mixed);
    const tightening: IAutoMovieRecoverySqpTightening =
      AutoMovieRecoveryCameraMap.chooseSqpTightening(
        model.physicalRows,
        result.selected,
        lambda,
        mixed,
        norm,
        mixedNorm,
      );
    result.report.correctionTightening = tightening;
    result.correct = (values: readonly number[]): number[] | null => {
      if (result.report.correctionAttempted)
        throw new Error("camera-sqp: one correction per base model required");
      result.report.correctionAttempted = true;
      if (values.length !== H) {
        result.report.correctionFailure = "trial-values-unresolved";
        return null;
      }
      if (tightening.value === null) {
        result.report.correctionFailure = "target-unresolved";
        return null;
      }
      const right: number[] = [];
      for (let index: number = 0; index < H; index++) {
        const margin: number =
          length(model.physicalRows[result.selected[index]!]!.values) *
          tightening.value;
        const value: number = -values[index]! - margin;
        // The desired negative margin must survive in this RHS; the RHS itself may be positive.
        if (margin <= 0 || value >= -values[index]!) {
          result.report.correctionFailure = "trial-target-unresolved";
          return null;
        }
        right.push(value);
      }
      const correction: number[] = new Array<number>(n).fill(0);
      for (let k: number = 0; k < H; k++) {
        let projection: number = 0;
        for (let at: number = 0; at < H; at++)
          projection += retainedFactor.rightColumns[k]![at]! * right[at]!;
        const amount: number = projection / retainedFactor.singularValues[k]!;
        for (let at: number = 0; at < q; at++)
          correction[coordinates[at]!]! +=
            retainedFactor.leftColumns[k]![at]! * amount;
      }
      const answer: number[] = model.fromMetric(correction);
      if (answer.length !== n) {
        result.report.correctionFailure = "correction-unresolved";
        return null;
      }
      if (length(answer) > mixedNorm) {
        result.report.correctionFailure = "correction-too-large";
        return null;
      }
      for (let at: number = 0; at < H; at++) {
        const row: IAutoMovieSimplexAtom =
          model.physicalRows[result.selected[at]!]!;
        let value: number = -right[at]!;
        for (let entry: number = 0; entry < row.indices.length; entry++)
          value += row.values[entry]! * answer[row.indices[entry]!]!;
        if (Math.abs(value) > tolerance * Math.max(1, Math.abs(right[at]!))) {
          result.report.correctionFailure = "correction-equality-unresolved";
          return null;
        }
      }
      result.report.correctionSupported = true;
      return answer;
    };
    return result;
  }

  /**
   * Retain the scaled upper arrowhead factor of a point-first bundle QR. Supply
   * the independent point blocks, reduced camera block and original column
   * scales in the current chart. Returned actions take camera coordinates
   * first, then three coordinates per point.
   */
  export function createMapMetric(
    triangles: readonly (readonly (readonly number[])[])[],
    reduced: readonly (readonly number[])[],
    pointScales: readonly (readonly number[])[],
    cameraScales: readonly number[],
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoveryMapMetric {
    const cameraWidth: number = cameraScales.length;
    const camera: number[][] = AutoMovieEngineMath.reduceQrDesign(
      reduced,
      new Array<number>(reduced.length).fill(0),
      {
        maxEntries: budget.maxLinearEntries,
        maxWork: reduced.length * cameraWidth * (cameraWidth + 1),
      },
    ).rows;
    return AutoMovieRecoveryCameraMap.createMapTriangularMetric(
      triangles,
      camera,
      pointScales,
      cameraScales,
    );
  }

  /**
   * Bind a point-first upper factor and original positive column scales to
   * physical metric and whitening actions. Vectors put camera coordinates
   * first. Sparse rows carry ordered original column addresses. Invalid
   * factors, width mismatches or a requested unresolved action throw. The
   * optional whitening path can decline an unresolved pivot.
   */
  export function createMapTriangularMetric(
    triangles: readonly (readonly (readonly number[])[])[],
    camera: readonly (readonly number[])[],
    pointScales: readonly (readonly number[])[],
    cameraScales: readonly number[],
  ): IAutoMovieRecoveryMapTriangularMetric {
    const cameraWidth: number = cameraScales.length;
    const width: number = cameraWidth + 3 * triangles.length;
    validateRecoveryMapMetricScales(cameraScales, pointScales);
    if (camera.length !== cameraWidth || pointScales.length !== triangles.length)
      throw new Error(
        "camera-feasible: matching owned factor and positive original scales required",
      );
    for (let axis: number = 0; axis < cameraWidth; axis++) {
      const row: readonly number[] | undefined = camera[axis];
      if (row?.length !== cameraWidth)
        throw new Error(
          "camera-feasible: matching owned factor and positive original scales required",
        );
    }
    for (let point: number = 0; point < triangles.length; point++) {
      const rows: readonly (readonly number[])[] | undefined = triangles[point];
      if (rows?.length !== 3)
        throw new Error(
          "camera-feasible: matching owned factor and positive original scales required",
        );
      for (let axis: number = 0; axis < 3; axis++) {
        const row: readonly number[] | undefined = rows[axis];
        if (
          row === undefined ||
          row.length < cameraWidth + 3 ||
          row.length > cameraWidth + 4
        )
          throw new Error(
            "camera-feasible: matching owned factor and positive original scales required",
          );
      }
    }
    function divide(value: number, pivot: number): number {
      const answer: number = value / pivot;
      if (pivot === 0 || overflowed(answer))
        throw new Error("camera-feasible: unresolved triangular metric action");
      return answer;
    }
    function tryWhiten(row: IAutoMovieSimplexAtom): IAutoMovieSimplexAtom | null {
      AutoMovieRecoveryCameraMap.validateMapMetricRow(row, width);
      const cameraRight: number[] = new Array<number>(cameraWidth).fill(0);
      const points: Map<number, number[]> = new Map();
      for (let at: number = 0; at < row.indices.length; at++) {
        const axis: number = row.indices[at]!;
        if (axis < cameraWidth)
          cameraRight[axis] = row.values[at]! / cameraScales[axis]!;
        else {
          const point: number = Math.floor((axis - cameraWidth) / 3);
          const local: number = (axis - cameraWidth) % 3;
          let right: number[] | undefined = points.get(point);
          if (right === undefined) {
            right = [0, 0, 0];
            points.set(point, right);
          }
          right[local] = row.values[at]! / pointScales[point]![local]!;
        }
      }
      for (const [point, right] of points) {
        const triangular: readonly (readonly number[])[] = triangles[point]!;
        for (let axis: number = 0; axis < 3; axis++) {
          let value: number = right[axis]!;
          for (let previous: number = 0; previous < axis; previous++)
            value -= triangular[previous]![axis]! * right[previous]!;
          right[axis] = value / triangular[axis]![axis]!;
          if (triangular[axis]![axis] === 0 || overflowed(right[axis]!))
            return null;
        }
        for (let column: number = 0; column < cameraWidth; column++)
          for (let axis: number = 0; axis < 3; axis++)
            cameraRight[column]! -= triangular[axis]![3 + column]! * right[axis]!;
      }
      for (let axis: number = 0; axis < cameraWidth; axis++) {
        let value: number = cameraRight[axis]!;
        for (let previous: number = 0; previous < axis; previous++)
          value -= camera[previous]![axis]! * cameraRight[previous]!;
        cameraRight[axis] = value / camera[axis]![axis]!;
        if (camera[axis]![axis] === 0 || overflowed(cameraRight[axis]!))
          return null;
      }
      const indices: number[] = Array.from(
        { length: cameraWidth },
        (_: unknown, axis: number): number => axis,
      );
      const values: number[] = cameraRight;
      for (const [point, right] of points)
        for (let axis: number = 0; axis < 3; axis++) {
          indices.push(cameraWidth + 3 * point + axis);
          values.push(right[axis]!);
        }
      return { indices, values, offset: row.offset };
    }
    return {
      width,
      tryWhiten,
      whiten: (row: IAutoMovieSimplexAtom): IAutoMovieSimplexAtom => {
        const result: IAutoMovieSimplexAtom | null = tryWhiten(row);
        if (result === null)
          throw new Error("camera-feasible: unresolved triangular metric action");
        return result;
      },
      unwhiten: (step: readonly number[]): number[] => {
        if (step.length !== width)
          throw new Error("camera-feasible: metric width mismatch");
        const cameraStep: number[] = step.slice(0, cameraWidth);
        for (let axis: number = cameraWidth - 1; axis >= 0; axis--) {
          let value: number = cameraStep[axis]!;
          for (let next: number = axis + 1; next < cameraWidth; next++)
            value -= camera[axis]![next]! * cameraStep[next]!;
          cameraStep[axis] = divide(value, camera[axis]![axis]!);
        }
        const physical: number[] = cameraStep.map(
          (value: number, axis: number): number => value / cameraScales[axis]!,
        );
        for (let point: number = 0; point < triangles.length; point++) {
          const triangle: readonly (readonly number[])[] = triangles[point]!;
          const local: number[] = step.slice(
            cameraWidth + 3 * point,
            cameraWidth + 3 * point + 3,
          );
          for (let axis: number = 2; axis >= 0; axis--) {
            let value: number = local[axis]!;
            for (let column: number = 0; column < cameraWidth; column++)
              value -= triangle[axis]![3 + column]! * cameraStep[column]!;
            for (let next: number = axis + 1; next < 3; next++)
              value -= triangle[axis]![next]! * local[next]!;
            local[axis] = divide(value, triangle[axis]![axis]!);
          }
          for (let axis: number = 0; axis < 3; axis++)
            physical.push(local[axis]! / pointScales[point]![axis]!);
        }
        if (physical.some(overflowed))
          throw new Error("camera-feasible: nonrepresentable physical step");
        return physical;
      },
      toPhysicalCovector: (value: readonly number[]): number[] => {
        if (value.length !== width)
          throw new Error("camera-feasible: metric covector width mismatch");
        const physical: number[] = new Array<number>(width).fill(0);
        for (let column: number = 0; column < cameraWidth; column++)
          for (let row: number = 0; row <= column; row++)
            physical[column]! += camera[row]![column]! * value[row]!;
        for (let point: number = 0; point < triangles.length; point++) {
          const triangle: readonly (readonly number[])[] = triangles[point]!;
          for (let row: number = 0; row < 3; row++) {
            const at: number = cameraWidth + 3 * point + row;
            for (let column: number = row; column < 3; column++)
              physical[cameraWidth + 3 * point + column]! +=
                triangle[row]![column]! * value[at]!;
            for (let column: number = 0; column < cameraWidth; column++)
              physical[column]! += triangle[row]![3 + column]! * value[at]!;
          }
          for (let axis: number = 0; axis < 3; axis++)
            physical[cameraWidth + 3 * point + axis]! *=
              pointScales[point]![axis]!;
        }
        for (let axis: number = 0; axis < cameraWidth; axis++)
          physical[axis]! *= cameraScales[axis]!;
        if (physical.some(overflowed))
          throw new Error("camera-feasible: nonrepresentable physical covector");
        return physical;
      },
    };
  }

  /**
   * Describe every requested view in input order using the final accepted scene
   * revision and its remaining support lists. Report registered views,
   * insufficient support, a refusal in the current revision, or a view that was
   * never attempted against that revision. Copy recorded refusal reasons.
   */
  export function describeSceneRegistration(
    result: IAutoMovieRecoveryCameraSceneEstimate,
    support: readonly (readonly IAutoMovieRecoverySceneCandidate[])[],
  ): IAutoMovieRecoverySceneRegistration[] {
    const last: (number | null)[] = result.poses.map((): null => null);
    result.attempts.forEach(
      (attempt: (typeof result.attempts)[number], at: number): void => {
        last[attempt.viewIndex] = at;
      },
    );
    return result.poses.map(
      (
        pose: (typeof result.poses)[number],
        viewIndex: number,
      ): IAutoMovieRecoverySceneRegistration => {
        const candidates: number = support[viewIndex]!.length;
        const lastAttempt: number | null = last[viewIndex]!;
        if (pose !== null)
          return {
            viewIndex,
            status: "registered",
            candidates,
            lastAttempt,
            reasons: [],
          };
        if (result.registeredViews.length === 0)
          return {
            viewIndex,
            status: "not-attempted",
            candidates,
            lastAttempt,
            reasons: ["seed-component-unavailable"],
          };
        if (candidates < result.policy.minimumResectionInliers)
          return {
            viewIndex,
            status: "insufficient-support",
            candidates,
            lastAttempt,
            reasons: ["insufficient-distinct-existing-map-support"],
          };
        if (
          lastAttempt !== null &&
          result.attempts[lastAttempt]!.revision === result.revision
        )
          return {
            viewIndex,
            status: "refused",
            candidates,
            lastAttempt,
            reasons: result.attempts[lastAttempt]!.reasons.slice(),
          };
        return {
          viewIndex,
          status: "not-attempted",
          candidates,
          lastAttempt,
          reasons: [
            result.stopReason === "budget-exhausted"
              ? "scene-work-budget-exhausted-before-attempt"
              : "no-remaining-qualified-transaction",
          ],
        };
      },
    );
  }

  /**
   * Return pixel coordinates, a Jacobian and two Hessians for the current
   * pinhole map. Use `null` tangent for six ordinary camera coordinates, an
   * empty tangent for a fixed camera, or two directions for the seed sphere
   * chart. Rotations use radians, and point coordinates use the map gauge. An
   * unsupported depth or arithmetic returns `null`.
   */
  export function differentiateMapProjection(
    pose: IAutoMovieRecoveryMapPose,
    point: readonly [number, number, number],
    intrinsic: readonly number[],
    tangent: readonly (readonly [number, number, number])[] | null,
  ): IAutoMovieRecoveryMapLocalCurvature | null {
    if (
      pose.rotation.length !== 9 ||
      pose.translation.length !== 3 ||
      point.length !== 3 ||
      intrinsic.length !== 9 ||
      (tangent !== null && tangent.length !== 0 && tangent.length !== 2)
    )
      throw new Error("camera-curvature: owned local chart required");
    if (tangent !== null)
      for (let axis: number = 0; axis < tangent.length; axis++) {
        const row: readonly number[] | undefined = tangent[axis];
        if (row?.length !== 3)
          throw new Error("camera-curvature: owned local chart required");
      }
    const count: number = tangent === null ? 6 : tangent.length === 0 ? 0 : 5;
    const width: number = count + 3;
    const { rotated, camera: q }: transformRecoveryMapPoint.ICoordinates =
      transformRecoveryMapPoint(pose, point);
    // The curvature terms divide by the depth twice; a depth whose inverse square
    // overflows has no representable second derivative.
    const inverseDepth: number = 1 / q[2]!;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      q[2]! <= 0 ||
      q.some(overflowed) ||
      inverseDepth * inverseDepth === Infinity
    )
      return null;
    const { pixel, gradient }: evaluateRecoveryMapProjectionChart.IChart =
      evaluateRecoveryMapProjectionChart(q, intrinsic);
    const first: number[][] = Array.from({ length: 3 }, (): number[] =>
      new Array<number>(width).fill(0),
    );
    const second: number[][][] = Array.from({ length: 3 }, (): number[][] =>
      Array.from({ length: width }, (): number[] =>
        new Array<number>(width).fill(0),
      ),
    );
    function cross(
      axis: number,
      value: readonly number[],
      component: number,
    ): number {
      return component === (axis + 1) % 3
        ? -value[(axis + 2) % 3]!
        : component === (axis + 2) % 3
          ? value[(axis + 1) % 3]!
          : 0;
    }
    if (count > 0) {
      for (let axis: number = 0; axis < 3; axis++)
        for (let component: number = 0; component < 3; component++) {
          first[component]![axis] = cross(axis, rotated, component);
          for (let other: number = 0; other < 3; other++)
            second[component]![axis]![other] =
              ((component === other ? rotated[axis]! : 0) +
                (component === axis ? rotated[other]! : 0)) /
                2 -
              (axis === other ? rotated[component]! : 0);
        }
      if (tangent === null) {
        for (let axis: number = 0; axis < 3; axis++) first[axis]![3 + axis] = 1;
      } else {
        const norm: number = Math.hypot(...pose.translation);
        if (norm <= 0) return null;
        const squared: number = norm * norm,
          fourth: number = squared * squared;
        const products: number[] = tangent.map((row: readonly number[]): number =>
          row.reduce(
            (sum: number, value: number, axis: number): number =>
              sum + value * pose.translation[axis]!,
            0,
          ),
        );
        if ([squared, fourth, ...products].some(overflowed)) return null;
        const differential: [number, number, number][] | null =
          AutoMovieRecoveryCameraMap.differentiateMapTangent(
            pose.translation,
            tangent,
          );
        if (differential === null) return null;
        for (let axis: number = 0; axis < 2; axis++)
          for (let component: number = 0; component < 3; component++) {
            first[component]![3 + axis] = differential[axis]![component]!;
            for (let other: number = 0; other < 2; other++) {
              const dot: number = tangent[axis]!.reduce(
                (sum: number, value: number, at: number): number =>
                  sum + value * tangent[other]![at]!,
                0,
              );
              second[component]![3 + axis]![3 + other] =
                -(
                  tangent[axis]![component]! * products[other]! +
                  tangent[other]![component]! * products[axis]! +
                  pose.translation[component]! * dot
                ) /
                  squared +
                (3 *
                  pose.translation[component]! *
                  products[axis]! *
                  products[other]!) /
                  fourth;
            }
          }
      }
    }
    for (let axis: number = 0; axis < 3; axis++) {
      const column: number[] = [
        pose.rotation[axis]!,
        pose.rotation[3 + axis]!,
        pose.rotation[6 + axis]!,
      ];
      for (let component: number = 0; component < 3; component++) {
        first[component]![count + axis] = column[component]!;
        if (count > 0)
          for (let rotation: number = 0; rotation < 3; rotation++) {
            const mixedDerivative: number = cross(rotation, column, component);
            second[component]![count + axis]![rotation] = mixedDerivative;
            second[component]![rotation]![count + axis] = mixedDerivative;
          }
      }
    }
    const jacobian: number[][] = [],
      hessians: number[][][] = [];
    for (let pixelAxis: number = 0; pixelAxis < 2; pixelAxis++) {
      const local: number[] = new Array<number>(width).fill(0);
      const hessian: number[][] = Array.from({ length: width }, (): number[] =>
        new Array<number>(width).fill(0),
      );
      for (let axis: number = 0; axis < width; axis++) {
        for (let component: number = 0; component < 3; component++)
          local[axis]! +=
            gradient[pixelAxis]![component]! * first[component]![axis]!;
        for (let other: number = axis; other < width; other++) {
          let value: number = 0;
          for (let component: number = 0; component < 3; component++) {
            value +=
              gradient[pixelAxis]![component]! *
              second[component]![axis]![other]!;
            for (let next: number = 0; next < 3; next++) {
              const quotient: number =
                -(
                  (next === 2 ? gradient[pixelAxis]![component]! : 0) +
                  (component === 2 ? gradient[pixelAxis]![next]! : 0)
                ) / q[2]!;
              value += first[component]![axis]! * quotient * first[next]![other]!;
            }
          }
          hessian[other]![axis] = value;
          hessian[axis]![other] = value;
        }
      }
      if (
        local.some(overflowed) ||
        hessian.some((row: number[]): boolean => row.some(overflowed))
      )
        return null;
      jacobian.push(local);
      hessians.push(hessian);
    }
    if (pixel.some(overflowed)) return null;
    return { pixel, jacobian, hessians };
  }

  /**
   * Factor a scaled camera/point arrowhead and check whether its fixed physical
   * rows can be whitened. The result reports an admitted metric and rows, or
   * the unresolved point pivot, camera pivot or row action. Malformed shapes
   * and capacities throw.
   */
  export function factorMapCurvature(
    blocks: IAutoMovieRecoveryMapCurvatureBlocks,
    cameraScales: readonly number[],
    pointScales: readonly (readonly number[])[],
    physicalRows: readonly IAutoMovieSimplexAtom[],
  ): IAutoMovieRecoveryMapCurvatureFit {
    const cameraWidth: number = cameraScales.length;
    validateRecoveryMapMetricScales(cameraScales, pointScales);
    if (
      blocks.camera.length !== cameraWidth ||
      blocks.points.length !== pointScales.length
    )
      throw new Error(
        "camera-curvature: matching owned arrowhead shapes required",
      );
    for (let axis: number = 0; axis < cameraWidth; axis++) {
      const row: number[] | undefined = blocks.camera[axis];
      if (row?.length !== cameraWidth)
        throw new Error(
          "camera-curvature: matching owned arrowhead shapes required",
        );
    }
    for (let point: number = 0; point < blocks.points.length; point++) {
      const rows: number[][] | undefined = blocks.points[point];
      if (rows?.length !== 3)
        throw new Error(
          "camera-curvature: matching owned arrowhead shapes required",
        );
      for (let axis: number = 0; axis < 3; axis++) {
        const row: number[] | undefined = rows[axis];
        if (row?.length !== cameraWidth + 3)
          throw new Error(
            "camera-curvature: matching owned arrowhead shapes required",
          );
      }
    }
    for (const row of physicalRows)
      AutoMovieRecoveryCameraMap.validateMapMetricRow(row, cameraWidth + 3 * pointScales.length);
    for (const point of blocks.points) {
      for (let axis: number = 0; axis < 3; axis++) {
        let value: number = point[axis]![axis]!;
        for (let previous: number = 0; previous < axis; previous++)
          value -= point[previous]![axis]! ** 2;
        if (value <= 0)
          return { metric: null, rows: null, reason: "point-pivot" };
        const root: number = Math.sqrt(value);
        if (root <= 0) return { metric: null, rows: null, reason: "point-pivot" };
        point[axis]![axis] = root;
        for (let column: number = axis + 1; column < cameraWidth + 3; column++) {
          value = point[axis]![column]!;
          for (let previous: number = 0; previous < axis; previous++)
            value -= point[previous]![axis]! * point[previous]![column]!;
          value /= root;
          // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
          if (Math.abs(value) === Infinity)
            return { metric: null, rows: null, reason: "point-pivot" };
          point[axis]![column] = value;
        }
      }
      for (let axis: number = 0; axis < cameraWidth; axis++)
        for (let column: number = axis; column < cameraWidth; column++) {
          let value: number = blocks.camera[axis]![column]!;
          for (let component: number = 0; component < 3; component++)
            value -=
              point[component]![3 + axis]! * point[component]![3 + column]!;
          // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
          if (Math.abs(value) === Infinity)
            return { metric: null, rows: null, reason: "camera-pivot" };
          blocks.camera[axis]![column] = value;
        }
    }
    for (let axis: number = 0; axis < cameraWidth; axis++) {
      let value: number = blocks.camera[axis]![axis]!;
      for (let previous: number = 0; previous < axis; previous++)
        value -= blocks.camera[previous]![axis]! ** 2;
      if (value <= 0) return { metric: null, rows: null, reason: "camera-pivot" };
      const root: number = Math.sqrt(value);
      if (root <= 0) return { metric: null, rows: null, reason: "camera-pivot" };
      blocks.camera[axis]![axis] = root;
      for (let column: number = axis + 1; column < cameraWidth; column++) {
        value = blocks.camera[axis]![column]!;
        for (let previous: number = 0; previous < axis; previous++)
          value -=
            blocks.camera[previous]![axis]! * blocks.camera[previous]![column]!;
        value /= root;
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (Math.abs(value) === Infinity)
          return { metric: null, rows: null, reason: "camera-pivot" };
        blocks.camera[axis]![column] = value;
      }
    }
    const metric: IAutoMovieRecoveryMapTriangularMetric =
      AutoMovieRecoveryCameraMap.createMapTriangularMetric(
        blocks.points,
        blocks.camera,
        pointScales,
        cameraScales,
      );
    const rows: IAutoMovieSimplexAtom[] = [];
    for (const physical of physicalRows) {
      const row: IAutoMovieSimplexAtom | null = metric.tryWhiten(physical);
      if (row === null)
        return { metric: null, rows: null, reason: "row-whitening" };
      rows.push(row);
    }
    return { metric, rows, reason: null };
  }

  /**
   * Measure independent local observability in a rectangular undamped
   * least-squares design. Supply finite rows and the paired right-hand side, a
   * minimum singular ratio and linear limits. Return owned column scales and
   * the reduced orthogonal factors. Zero or dependent directions and exceeded
   * budgets throw.
   */
  export function factorMapDesign(
    design: readonly (readonly number[])[],
    right: readonly number[],
    minimumRatio: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoveryMapDesignFactor {
    const width: number = design[0]?.length ?? 0;
    if (
      width < 1 ||
      design.length !== right.length ||
      (design.length + width) * width > budget.maxLinearEntries ||
      width * width > budget.maxLinearEntries
    )
      throw new Error(
        "camera-map: inadmissible local design dimensions or damping",
      );
    const scales: number[] = new Array<number>(width).fill(0);
    for (const row of design) {
      if (row.length !== width)
        throw new Error("camera-map: rectangular local design required");
      for (let column: number = 0; column < width; column++)
        scales[column] = Math.hypot(scales[column]!, row[column]!);
    }
    if (scales.some((value: number): boolean => value <= 0))
      throw new Error("camera-map: unresolved local direction");
    const rows: number[][] = design.map((row: readonly number[]): number[] =>
      row.map((value: number, at: number): number => value / scales[at]!),
    );
    const options: IAutoMovieSingularMatrixBudget = {
      maxEntries: budget.maxLinearEntries,
      maxSweeps: budget.maxSingularSweeps,
      orthogonalityTolerance: 1e-12,
    };
    const compressed: IAutoMovieQrDesignReduction | null =
      rows.length >= 2 * width
        ? AutoMovieEngineMath.reduceQrDesign(rows, right, {
            maxEntries: budget.maxLinearEntries,
            maxWork: rows.length * width * (width + 1),
          })
        : null;
    const solveRows: number[][] = compressed?.rows ?? rows;
    const solveRight: readonly number[] = compressed?.right ?? right;
    const rank: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(solveRows, options);
    const designRatio: number =
      rank.singularValues[width - 1]! / rank.singularValues[0]!;
    if (designRatio < minimumRatio)
      throw new Error("camera-map: rank-degenerate local design");
    return { scales, rows, solveRows, solveRight, rank, designRatio };
  }

  /**
   * Test the exact fixed first-camera gauge. Rotation must contain the
   * row-major identity and translation must contain three zeros.
   */
  export function isMapIdentityGauge(
    pose: IAutoMovieRecoveryMapPose,
  ): boolean {
    return (
      pose.rotation.length === 9 &&
      pose.translation.length === 3 &&
      pose.rotation[0] === 1 &&
      pose.rotation[1] === 0 &&
      pose.rotation[2] === 0 &&
      pose.rotation[3] === 0 &&
      pose.rotation[4] === 1 &&
      pose.rotation[5] === 0 &&
      pose.rotation[6] === 0 &&
      pose.rotation[7] === 0 &&
      pose.rotation[8] === 1 &&
      pose.translation[0] === 0 &&
      pose.translation[1] === 0 &&
      pose.translation[2] === 0
    );
  }

  /**
   * Bound how much stored binary64 dual weights can change the reconstructed
   * physical step and row prices. Supply validated sparse rows, their actual
   * stored weights and the returned direction. The result gives the outward
   * aggregate, minimum price and gap. A nonpositive exact simplex mass throws.
   */
  export function measureFeasibleArithmetic(
    rows: readonly IAutoMovieSimplexAtom[],
    solution: IAutoMovieSimplexMinimum,
  ): IAutoMovieRecoveryFeasibleArithmetic {
    function up(value: number): number {
      return AutoMovieEngineMath.adjacentFloat64(value, true);
    }
    function down(value: number): number {
      return AutoMovieEngineMath.adjacentFloat64(value, false);
    }
    function gamma(operations: number): number {
      const product: number = up(operations * (Number.EPSILON / 2));
      if (product >= 0.5)
        throw new Error(
          "camera-feasible: bounded arithmetic operation count required",
        );
      return up(product / down(1 - product));
    }
    function underflow(operations: number): number {
      return up(
        up(operations * Number.MIN_VALUE) /
          down(1 - up(operations * (Number.EPSILON / 2))),
      );
    }
    let lowerMass: number = 0,
      upperMass: number = 0,
      absolute: number = 0;
    for (let at: number = 0; at < rows.length; at++) {
      const weight: number = solution.weights[at]!;
      lowerMass = Math.max(0, down(lowerMass + weight));
      upperMass = up(upperMass + weight);
      let maximum: number = 0;
      for (const value of rows[at]!.values)
        maximum = Math.max(maximum, Math.abs(value));
      absolute = up(absolute + up(weight * maximum));
    }
    if (lowerMass <= 0)
      throw new Error("camera-feasible: positive exact simplex mass required");
    const formation: number = up(
      up(gamma(2 * rows.length) * absolute) + underflow(2 * rows.length),
    );
    let maximumAggregate: number = 0;
    for (const value of solution.aggregate)
      maximumAggregate = Math.max(maximumAggregate, Math.abs(value));
    const massError: number = Math.max(
      up(Math.abs(lowerMass - 1)),
      up(Math.abs(upperMass - 1)),
    );
    const aggregate: number = up(
      up(formation + up(maximumAggregate * massError)) / lowerMass,
    );
    let minimumLower: number = Infinity,
      minimumUpper: number = Infinity;
    let weightedError: number = 0,
      weightedMagnitude: number = 0;
    for (let at: number = 0; at < rows.length; at++) {
      const row: IAutoMovieSimplexAtom = rows[at]!;
      let norm: number = 0,
        terms: number = Math.abs(row.offset),
        price: number = row.offset;
      for (let entry: number = 0; entry < row.indices.length; entry++) {
        const coefficient: number = row.values[entry]!;
        const product: number =
          coefficient * solution.aggregate[row.indices[entry]!]!;
        norm = up(norm + Math.abs(coefficient));
        terms = up(terms + up(Math.abs(product)));
        price += product;
      }
      const error: number = up(
        up(norm * aggregate) +
          up(
            up(gamma(2 * row.indices.length + 1) * terms) +
              underflow(2 * row.indices.length + 1),
          ),
      );
      minimumLower = Math.min(minimumLower, down(price - error));
      minimumUpper = Math.min(minimumUpper, up(price + error));
      weightedError = up(weightedError + up(solution.weights[at]! * error));
      const magnitude: number = up(
        Math.abs(price) + Math.abs(solution.minimumPrice),
      );
      weightedMagnitude = up(
        weightedMagnitude + up(solution.weights[at]! * magnitude),
      );
    }
    const minimumPrice: number = Math.max(
      up(Math.abs(solution.minimumPrice - minimumLower)),
      up(Math.abs(solution.minimumPrice - minimumUpper)),
    );
    const sumError: number = up(
      up(
        gamma(4 * rows.length + 2) *
          up(weightedMagnitude + solution.gapMassAllowance),
      ) + underflow(4 * rows.length + 2),
    );
    const inverseMassError: number = up(massError / lowerMass);
    const gap: number = up(
      up(up(sumError + weightedError) / lowerMass) +
        up(
          up(minimumPrice + up(solution.gap * inverseMassError)) +
            up(solution.gapMassAllowance / lowerMass),
        ),
    );
    return { aggregate, minimumPrice, gap };
  }

  /**
   * Predict decrease for an actual increment in the current undamped robust
   * model. Coordinates list camera step first and three values per landmark.
   * Return the negative model change in squared pixel objective units, or null
   * for unrepresentable arithmetic. Wrong widths or original-design row shape
   * throw.
   */
  export function predictMapDecrease(
    blocks: readonly IAutoMovieRecoveryMapJointBlock[],
    gradient: readonly number[],
    increment: readonly number[],
  ): number | null {
    const cameraWidth: number = gradient.length - 3 * blocks.length;
    if (
      blocks.length < 1 ||
      cameraWidth < 1 ||
      increment.length !== gradient.length
    )
      throw new Error(
        "camera-regularization: matching physical coordinates required",
      );
    let linear: number = 0,
      quadratic: number = 0;
    for (let axis: number = 0; axis < gradient.length; axis++)
      linear += gradient[axis]! * increment[axis]!;
    for (let point: number = 0; point < blocks.length; point++) {
      const block: IAutoMovieRecoveryMapJointBlock = blocks[point]!;
      if (
        block.pointRows.length !== block.right.length ||
        block.cameraRows.length !== block.right.length
      )
        throw new Error(
          "camera-regularization: matching complete original rows required",
        );
      for (let row: number = 0; row < block.right.length; row++) {
        const camera: readonly number[] = block.cameraRows[row]!;
        const local: readonly number[] = block.pointRows[row]!;
        if (camera.length !== cameraWidth || local.length !== 3)
          throw new Error(
            "camera-regularization: original block layout required",
          );
        let value: number = 0;
        for (let axis: number = 0; axis < cameraWidth; axis++)
          value += camera[axis]! * increment[axis]!;
        for (let axis: number = 0; axis < 3; axis++)
          value += local[axis]! * increment[cameraWidth + 3 * point + axis]!;
        quadratic += value * value;
      }
    }
    const predicted: number = -linear - 0.5 * quadratic;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    return [linear, quadratic, predicted].some(
      (value: number): boolean => Math.abs(value) === Infinity,
    )
      ? null
      : predicted;
  }

  /**
   * Reserve reporting capacity for a direct feasible checkpoint. Charge 256
   * linear visits against the scene ledger and require an exact identity first
   * pose. Return owned direction options and the reporting cap for the
   * checkpoint population.
   */
  export function prepareCheckpointReportCapacity(
    pose: IAutoMovieRecoveryMapPose,
    budget: IAutoMovieRecoveryCameraSceneBudget,
    options: IAutoMovieRecoveryFeasibleJointOptions,
    work: IAutoMovieRecoverySceneWork,
  ): IAutoMovieRecoveryCheckpointReporting {
    AutoMovieRecoveryCameraMap.spendSceneWork(work, budget, "linearWork", 256);
    if (!AutoMovieRecoveryCameraMap.isMapIdentityGauge(pose))
      throw new Error(
        "camera-feasible: bounded full-population identity gauge required",
      );
    const feasible: IAutoMovieRecoveryFeasibleJointOptions = {
      directionBudget: {
        maxIterations: options.directionBudget.maxIterations,
        maxEntries: options.directionBudget.maxEntries,
        maxWork: options.directionBudget.maxWork,
      },
      maxResidentLinearEntries: options.maxResidentLinearEntries,
      sqpAcceleration: options.sqpAcceleration,
      adaptiveRegularization: options.adaptiveRegularization,
      laggedLagrangianMetric: options.laggedLagrangianMetric,
    };
    return {
      feasible,
      reporting: AutoMovieRecoveryCameraMap.prepareFeasibleReportCapacity(
        budget.maxResidentLinearEntries,
        feasible.maxResidentLinearEntries,
        0,
      ),
    };
  }

  /**
   * Admit a fixed feasible map's work and reserve its complete diagnostic
   * transfer. Omit report capacity to derive it from the fit's resident cap.
   * Charges apply through the supplied ledger callback. A malformed reporting
   * scope or insufficient retained capacity throws before solving.
   */
  export function prepareFeasibleMapReporting(
    poses: readonly IAutoMovieRecoveryMapPose[],
    landmarks: readonly IAutoMovieRecoveryMapLandmark[],
    intrinsics: readonly (readonly number[])[],
    budget: IAutoMovieRecoveryCameraMapBudget,
    options: IAutoMovieRecoveryFeasibleJointOptions,
    charge: (work: number) => void,
    capacity?: IAutoMovieRecoveryFeasibleReportCapacity,
  ): IAutoMovieRecoveryFeasibleMapReporting {
    const work: IAutoMovieRecoveryFeasibleMapWork =
      AutoMovieRecoveryCameraMap.prepareFeasibleMapWork(
        poses,
        landmarks,
        intrinsics,
        budget,
        options,
        charge,
      );
    let reporting: IAutoMovieRecoveryFeasibleReportCapacity | undefined =
      capacity;
    if (reporting === undefined) {
      charge(256);
      reporting = AutoMovieRecoveryCameraMap.prepareFeasibleReportCapacity(
        options.maxResidentLinearEntries,
        options.maxResidentLinearEntries,
        0,
      );
    }
    charge(64);
    if (
      reporting.sceneEntries <= 0 ||
      reporting.fitEntries > reporting.sceneEntries ||
      reporting.fitEntries > options.maxResidentLinearEntries - 512 ||
      reporting.reservedEntries <= 0
    )
      throw new Error("camera-feasible: owned reporting capacity required");
    if (work.retained > reporting.fitEntries)
      throw new AutoMovieRecoveryFeasibleCapacityError("resident");
    charge(1984);
    return { ...work, reporting };
  }

  /**
   * Size numerical storage and work for a fixed map with at least two cameras,
   * six tracked points and a fixed identity first pose. Return original chart
   * and observation counts plus the declared work estimates. Valid population
   * pressure can refuse resident capacity, direction entries or direction work
   * separately.
   */
  export function prepareFeasibleMapWork(
    initialPoses: readonly IAutoMovieRecoveryMapPose[],
    initialLandmarks: readonly IAutoMovieRecoveryMapLandmark[],
    intrinsics: readonly (readonly number[])[],
    budget: IAutoMovieRecoveryCameraMapBudget,
    options: IAutoMovieRecoveryFeasibleJointOptions,
    charge: (work: number) => void,
  ): IAutoMovieRecoveryFeasibleMapWork {
    const cameras: number = initialPoses.length;
    const points: number = initialLandmarks.length;
    if (points < 6 || cameras < 2 || points > budget.maxTracks)
      throw new Error("camera-feasible: bounded landmark metadata required");
    charge(4 * points);
    const observations: number = initialLandmarks.reduce(
      (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
        sum + landmark.observations.length,
      0,
    );
    const cameraWidth: number = 6 * cameras - 7;
    const width: number = cameraWidth + 3 * points;
    const adaptive: boolean = options.adaptiveRegularization === true;
    const agreementEntries: number = adaptive
      ? 4 * observations * (cameraWidth + 4) + 8 * width + 256
      : 0;
    const agreementWork: number = adaptive
      ? 32 * (observations * (cameraWidth + 4) + width + points + 1)
      : 0;
    // Every whitened pixel row has at most C camera and three point entries;
    // the dense objective has width entries. Reserve both result step copies.
    const directionCoefficients: number =
      width + observations * (cameraWidth + 3);
    const directionRows: number = observations + 1;
    const directionEntries: number =
      2 * directionCoefficients + 3 * directionRows + 2 * width + 128;
    const minimumDirectionWork: number =
      288 * directionCoefficients + 1058 * directionRows + 137 * width + 1025;
    // Four detached pose/point records need at most48V+16L scalars. The two
    // additionally retained best/mixed increments need2n=12V+6L-14; their
    // total60V+22L is below64*(E+L+V+1). The current increment is in16n.
    const retained: number =
      24 * observations * (cameraWidth + 20) +
      24 * cameraWidth * cameraWidth +
      24 * points * (cameraWidth + 4) +
      16 * width +
      128 +
      64 +
      64 * (observations + points + cameras + 1) +
      agreementEntries;
    const evaluationWork: number =
      8 * observations * (cameraWidth + 4) +
      32 *
        initialLandmarks.reduce(
          (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
            sum + landmark.observations.length ** 2,
          0,
        );
    const modelWork: number =
      12 * observations * (cameraWidth + 4) +
      8 * observations * cameraWidth * cameraWidth +
      12 * points * (cameraWidth + 4) +
      4 * (2 * observations + points) * cameraWidth * cameraWidth +
      4 * budget.maxSingularSweeps * cameraWidth ** 3 +
      54 * budget.maxSingularSweeps * (observations + points) +
      512;
    const identityGauge: boolean = AutoMovieRecoveryCameraMap.isMapIdentityGauge(
      initialPoses[0]!,
    );
    if (
      cameras < 2 ||
      intrinsics.length !== cameras ||
      points < 6 ||
      points > budget.maxTracks ||
      observations > budget.maxObservations ||
      (adaptive && (agreementEntries <= 0 || agreementWork <= 0)) ||
      ![
        retained,
        evaluationWork,
        modelWork,
        options.maxResidentLinearEntries,
        directionCoefficients,
        directionEntries,
        minimumDirectionWork,
        options.directionBudget.maxEntries,
        options.directionBudget.maxIterations,
        options.directionBudget.maxWork,
      ].every((value: number): boolean => value > 0) ||
      !identityGauge
    )
      throw new Error(
        "camera-feasible: bounded full-population identity gauge required",
      );
    // Only valid population-dependent capacity is recoverable by a scene owner.
    // Unsafe arithmetic, malformed configuration and the original gauge above
    // remain core errors even when a declared resource ceiling is also too small.
    if (retained > options.maxResidentLinearEntries)
      throw new AutoMovieRecoveryFeasibleCapacityError("resident");
    if (directionEntries > options.directionBudget.maxEntries)
      throw new AutoMovieRecoveryFeasibleCapacityError("direction-entries");
    if (minimumDirectionWork > options.directionBudget.maxWork)
      throw new AutoMovieRecoveryFeasibleCapacityError("direction-work");
    return {
      observations,
      cameraWidth,
      width,
      adaptive,
      agreementWork,
      retained,
      evaluationWork,
      modelWork,
    };
  }

  /**
   * Partition a scene and fit resident budget before retaining diagnostic
   * reports. Each persisted report consumes 512 scalar entries, and one more
   * report is reserved for the active report. Return the reduced scene and fit
   * capacity. Malformed limits or an exhausted reserve throw.
   */
  export function prepareFeasibleReportCapacity(
    sceneEntries: number,
    fitEntries: number,
    persistedReports: number,
  ): IAutoMovieRecoveryFeasibleReportCapacity {
    const reservedEntries: number = 512 * (persistedReports + 1);
    if (sceneEntries <= 0 || fitEntries <= 0 || persistedReports < 0)
      throw new Error("camera-feasible: safe fixed reporting scope required");
    if (reservedEntries >= sceneEntries)
      throw new AutoMovieRecoveryFeasibleCapacityError("resident");
    return {
      sceneEntries: sceneEntries - reservedEntries,
      fitEntries: Math.min(fitEntries - 512, sceneEntries - reservedEntries),
      reservedEntries,
    };
  }

  /**
   * Prepare bounded original point blocks and the gauge-fixed reduced camera
   * design. Supply finite observation rows, positive local rank limits and
   * declared linear capacity. Return original scales and the factored
   * camera/point inputs. Unresolved original directions or row mismatch throw.
   */
  export function prepareMapJointBlocks(
    blocks: readonly IAutoMovieRecoveryMapJointBlock[],
    minimumRatio: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
    measureGradient: boolean,
  ): IAutoMovieRecoveryMapJointPreparation {
    const totalRows: number = blocks.reduce(
      (sum: number, block: (typeof blocks)[number]): number =>
        sum + block.right.length,
      0,
    );
    const cameraWidth: number = blocks[0]?.cameraRows[0]?.length ?? 0;
    const localWidth: number = cameraWidth + 4;
    const maximumLocalEntries: number =
      blocks.reduce(
        (maximum: number, block: (typeof blocks)[number]): number =>
          Math.max(maximum, block.right.length + 3),
        totalRows,
      ) * localWidth;
    const maximumReducedEntries: number =
      (totalRows + 2 * cameraWidth) * cameraWidth;
    if (
      blocks.length < 1 ||
      cameraWidth < 1 ||
      maximumLocalEntries > budget.maxLinearEntries ||
      maximumReducedEntries > budget.maxLinearEntries
    )
      throw new Error("camera-map: bounded joint blocks required");
    const cameraScales: number[] = new Array<number>(cameraWidth).fill(0);
    const pointScales: number[][] = [];
    let minimumPointDesignRatio: number = Infinity,
      gradient: number = 0;
    for (const block of blocks) {
      if (
        block.right.length < 4 ||
        block.right.length % 2 !== 0 ||
        block.pointRows.length !== block.right.length ||
        block.cameraRows.length !== block.right.length
      )
        throw new Error(
          "camera-map: at least two complete observations per landmark required",
        );
      const scales: number[] = [0, 0, 0];
      for (let row: number = 0; row < block.right.length; row++) {
        if (
          block.pointRows[row]!.length !== 3 ||
          block.cameraRows[row]!.length !== cameraWidth
        )
          throw new Error("camera-map: point/camera Jacobian blocks required");
        for (let column: number = 0; column < 3; column++)
          scales[column] = Math.hypot(
            scales[column]!,
            block.pointRows[row]![column]!,
          );
        for (let column: number = 0; column < cameraWidth; column++)
          cameraScales[column] = Math.hypot(
            cameraScales[column]!,
            block.cameraRows[row]![column]!,
          );
      }
      if (scales.some((value: number): boolean => value <= 0))
        throw new Error("camera-map: unresolved landmark direction");
      const pointRows: number[][] = block.pointRows.map(
        (row: number[]): number[] =>
          row.map((value: number, at: number): number => value / scales[at]!),
      );
      const factors: IAutoMovieSingularDecomposition =
        AutoMovieEngineMath.decomposeSingularMatrix(pointRows, {
          maxEntries: budget.maxLinearEntries,
          maxSweeps: budget.maxSingularSweeps,
          orthogonalityTolerance: 1e-12,
        });
      const ratio: number =
        factors.singularValues[2]! / factors.singularValues[0]!;
      if (ratio < minimumRatio)
        throw new Error("camera-map: rank-degenerate landmark block");
      minimumPointDesignRatio = Math.min(minimumPointDesignRatio, ratio);
      if (measureGradient) {
        for (let column: number = 0; column < 3; column++)
          gradient = Math.max(
            gradient,
            Math.abs(
              pointRows.reduce(
                (sum: number, row: number[], at: number): number =>
                  sum + row[column]! * block.right[at]!,
                0,
              ),
            ),
          );
      }
      pointScales.push(scales);
    }
    if (cameraScales.some((value: number): boolean => value <= 0))
      throw new Error("camera-map: unresolved joint camera direction");
    if (measureGradient) {
      for (let column: number = 0; column < cameraWidth; column++) {
        let component: number = 0;
        for (const block of blocks)
          for (let row: number = 0; row < block.right.length; row++)
            component +=
              (block.cameraRows[row]![column]! / cameraScales[column]!) *
              block.right[row]!;
        gradient = Math.max(gradient, Math.abs(component));
      }
    }
    function eliminate(amount: number): IAutoMovieRecoveryMapElimination {
      if (amount < 0)
        throw new Error("camera-map: admitted elimination damping required");
      const reduced: number[][] = [],
        right: number[] = [],
        triangular: number[][][] = [];
      for (let at: number = 0; at < blocks.length; at++) {
        const block: (typeof blocks)[number] = blocks[at]!;
        const rows: number[][] = block.right.map(
          (value: number, row: number): number[] => [
            ...block.pointRows[row]!.map(
              (entry: number, column: number): number =>
                entry / pointScales[at]![column]!,
            ),
            ...block.cameraRows[row]!.map(
              (entry: number, column: number): number =>
                entry / cameraScales[column]!,
            ),
            value,
          ],
        );
        if (amount > 0)
          for (let column: number = 0; column < 3; column++)
            rows.push(
              Array.from(
                { length: localWidth },
                (_: unknown, index: number): number =>
                  index === column ? Math.sqrt(amount) : 0,
              ),
            );
        for (let column: number = 0; column < 3; column++)
          for (let row: number = rows.length - 1; row > column; row--) {
            const a: number = rows[column]![column]!,
              b: number = rows[row]![column]!;
            if (b === 0) continue;
            const norm: number = Math.hypot(a, b),
              cosine: number = a / norm,
              sine: number = b / norm;
            for (let index: number = column; index < localWidth; index++) {
              const first: number = rows[column]![index]!,
                second: number = rows[row]![index]!;
              rows[column]![index] = cosine * first + sine * second;
              rows[row]![index] = -sine * first + cosine * second;
            }
          }
        triangular.push(rows.slice(0, 3));
        for (const row of rows.slice(3)) {
          reduced.push(row.slice(3, 3 + cameraWidth));
          right.push(row[3 + cameraWidth]!);
        }
      }
      if (amount > 0)
        for (let row: number = 0; row < cameraWidth; row++) {
          reduced.push(
            Array.from(
              { length: cameraWidth },
              (_: unknown, column: number): number =>
                column === row ? Math.sqrt(amount) : 0,
            ),
          );
          right.push(0);
        }
      return { rows: reduced, right, triangular };
    }
    return {
      cameraWidth,
      cameraScales,
      pointScales,
      minimumPointDesignRatio,
      gradient: measureGradient ? gradient : null,
      eliminate,
    };
  }

  /**
   * Copy one explicit feasible scene request before user checkpoints. Keep
   * declared budgets for the report and derive an execution budget reserving 64
   * resident entries. Charge 256 linear visits. Direction bounds must fit
   * declared scene ceilings, and lagged curvature requires acceleration.
   */
  export function prepareSceneFeasibleRouting(
    budget: IAutoMovieRecoveryCameraSceneBudget,
    options: IAutoMovieRecoveryFeasibleJointOptions,
    work: IAutoMovieRecoverySceneWork,
  ): IAutoMovieRecoverySceneFeasibleRouting {
    if (budget.maxResidentLinearEntries <= 64)
      throw new Error("camera-scene-feasible: fixed routing retention required");
    AutoMovieRecoveryCameraMap.spendSceneWork(work, budget, "linearWork", 256);
    const declared: IAutoMovieRecoveryCameraSceneBudget = {
      maxPixels: budget.maxPixels,
      maxDescriptorPairs: budget.maxDescriptorPairs,
      maxTracks: budget.maxTracks,
      maxObservations: budget.maxObservations,
      maxResectionTrials: budget.maxResectionTrials,
      minimumResectionTrials: budget.minimumResectionTrials,
      maxLocalRefinements: budget.maxLocalRefinements,
      maxRefinementIterations: budget.maxRefinementIterations,
      maxLinearEntries: budget.maxLinearEntries,
      maxSingularSweeps: budget.maxSingularSweeps,
      maxViews: budget.maxViews,
      maxCameraAttempts: budget.maxCameraAttempts,
      maxTotalResectionTrials: budget.maxTotalResectionTrials,
      maxTriangulations: budget.maxTriangulations,
      maxJointFits: budget.maxJointFits,
      maxLinearWork: budget.maxLinearWork,
      maxResidentLinearEntries: budget.maxResidentLinearEntries,
    };
    const feasible: IAutoMovieRecoveryFeasibleJointOptions = {
      directionBudget: {
        maxIterations: options.directionBudget.maxIterations,
        maxEntries: options.directionBudget.maxEntries,
        maxWork: options.directionBudget.maxWork,
      },
      maxResidentLinearEntries: options.maxResidentLinearEntries,
      sqpAcceleration: options.sqpAcceleration,
      adaptiveRegularization: options.adaptiveRegularization,
      laggedLagrangianMetric: options.laggedLagrangianMetric,
    };
    if (
      ![
        feasible.directionBudget.maxIterations,
        feasible.directionBudget.maxEntries,
        feasible.directionBudget.maxWork,
        feasible.maxResidentLinearEntries,
      ].every((value: number): boolean => value > 0) ||
      (feasible.laggedLagrangianMetric === true &&
        feasible.sqpAcceleration !== true) ||
      feasible.directionBudget.maxEntries > declared.maxLinearEntries ||
      feasible.directionBudget.maxWork > declared.maxLinearWork ||
      feasible.maxResidentLinearEntries > declared.maxResidentLinearEntries
    )
      throw new Error(
        "camera-scene-feasible: safe method bounds within scene ceilings required",
      );
    const execution: IAutoMovieRecoveryCameraSceneBudget = {
      ...declared,
      maxResidentLinearEntries: declared.maxResidentLinearEntries - 64,
    };
    feasible.maxResidentLinearEntries = Math.min(
      feasible.maxResidentLinearEntries,
      execution.maxResidentLinearEntries,
    );
    return { declared, execution, feasible };
  }

  /**
   * Reserve fit-report retention inside an admitted scene seed transaction.
   * Charge 256 linear visits, then return the routing record with reporting
   * capacity and a reduced execution budget. A refused reserve leaves the
   * previous routing assignment untouched.
   */
  export function prepareSceneReportCapacity(
    routing: IAutoMovieRecoverySceneFeasibleRouting,
    work: IAutoMovieRecoverySceneWork,
  ): IAutoMovieRecoverySceneFeasibleRouting {
    AutoMovieRecoveryCameraMap.spendSceneWork(
      work,
      routing.execution,
      "linearWork",
      256,
    );
    const reporting: IAutoMovieRecoveryFeasibleReportCapacity =
      AutoMovieRecoveryCameraMap.prepareFeasibleReportCapacity(
        routing.execution.maxResidentLinearEntries,
        routing.feasible.maxResidentLinearEntries,
        routing.declared.maxCameraAttempts + 1,
      );
    return {
      ...routing,
      execution: {
        ...routing.execution,
        maxResidentLinearEntries: reporting.sceneEntries,
      },
      reporting,
    };
  }

  /**
   * Applies a six-coordinate update to a camera-map pose.
   *
   * The first three coordinates form a left rotation vector in radians. The
   * last three add translation in the pose's camera frame, using the current
   * reconstruction units. The method returns a fresh pose and throws when the
   * update has the wrong coordinate count.
   */
  export function stepMapPose(
    pose: IAutoMovieRecoveryMapPose,
    step: readonly number[],
  ): IAutoMovieRecoveryMapPose {
    if (step.length !== 6)
      throw new Error("camera-map: six-coordinate update required");
    const rotation: number[] = rotateRecoveryCameraFrame(pose.rotation, step);
    const translation: [number, number, number] = [
      pose.translation[0] + step[3]!,
      pose.translation[1] + step[4]!,
      pose.translation[2] + step[5]!,
    ];
    return { rotation, translation };
  }

  /**
   * Apply a left rotation in radians and two translation coefficients in the
   * supplied seed tangent basis. Normalize the changed translation to the
   * current radius and return an owned pose. A collapsed direction or
   * unresolved seed chart throws.
   */
  export function stepMapSeedPose(
    pose: IAutoMovieRecoveryMapPose,
    tangent: readonly (readonly [number, number, number])[],
    step: readonly number[],
  ): IAutoMovieRecoveryMapPose {
    const radius: number = Math.hypot(...pose.translation);
    if (Math.abs(radius - 1) > 1e-10)
      throw new Error("camera-map: unit seed translation required");
    const result: IAutoMovieRecoveryMapPose = AutoMovieRecoveryCameraMap.stepRelativePose(
      pose,
      tangent,
      step,
    );
    for (let axis: number = 0; axis < 3; axis++) {
      result.translation[axis] =
        pose.translation[axis]! +
        radius * (result.translation[axis]! - pose.translation[axis]! / radius);
    }
    return result;
  }

  /**
   * Update damping after one selected step using its actual-to-predicted
   * decrease ratio. A missing usable agreement keeps the previous damping. The
   * returned receipt records the update and the ratio. Nonpositive current
   * damping throws.
   */
  export function updateRegularization(
    damping: number,
    actualDecrease: number,
    predictedDecrease: number | null,
  ): IAutoMovieRecoveryRegularizationUpdate {
    /*
     * React to one selected increment using its undamped computed agreement. The
     * multiplier is the unclamped reciprocal accepted-radius rule from Ceres
     * levenberg_marquardt_strategy.cc, blob
     * 9e25466e61e0cc6a2c1136131c48c841bd365fcc, lines162-168. Radius caps, diagonal
     * clamps and rejected-step rules are absent. Source:
     * https://ceres-solver.googlesource.com/ceres-solver/+/master/internal/ceres/levenberg_marquardt_strategy.cc
     * This rule alone supplies no standard LM or constrained convergence theorem.
     */
    if (damping <= 0)
      throw new Error(
        "camera-regularization: positive previous damping required",
      );
    const result: IAutoMovieRecoveryRegularizationUpdate = {
      supported: false,
      reason: "decrease-unsupported",
      previousDamping: damping,
      damping,
      actualDecrease: bounded(actualDecrease) ? actualDecrease : null,
      predictedDecrease:
        predictedDecrease !== null && bounded(predictedDecrease)
          ? predictedDecrease
          : null,
      ratio: null,
      factor: null,
    };
    if (
      result.actualDecrease === null ||
      result.actualDecrease <= 0 ||
      result.predictedDecrease === null ||
      result.predictedDecrease <= 0
    )
      return result;
    const ratio: number = result.actualDecrease / result.predictedDecrease;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (ratio <= 0 || ratio === Infinity) {
      result.reason = "ratio-unsupported";
      return result;
    }
    result.ratio = ratio;
    const factor: number =
      ratio >= 1 ? 1 / 3 : Math.max(1 / 3, 1 - (2 * ratio - 1) ** 3);
    result.factor = factor;
    const next: number = damping * factor;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (next <= 0 || next === Infinity) {
      result.reason = "damping-unsupported";
      return result;
    }
    result.supported = true;
    result.reason = "accepted-agreement";
    result.damping = next;
    return result;
  }

  /**
   * Choose strict inward margin for selected affine constraints against the
   * mixed step's physical objective descent. Return the capped value, row price
   * and nominal power ceiling. The supplied SQP norm must lie strictly between
   * zero and one.
   */
  export function chooseSqpTightening(
    rows: readonly IAutoMovieSimplexAtom[],
    selected: readonly number[],
    multipliers: readonly number[],
    mixed: readonly number[],
    sqpNorm: number,
    mixedNorm: number,
  ): IAutoMovieRecoverySqpTightening {
    if (
      rows.length < 1 ||
      mixed.length < 1 ||
      selected.length !== multipliers.length ||
      sqpNorm <= 0 ||
      sqpNorm >= 1
    )
      throw new Error(
        "camera-sqp: admitted correction rows, dual and directions required",
      );
    const original: number = mixedNorm ** 2.5;
    const result: IAutoMovieRecoverySqpTightening = {
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      ceiling: original !== Infinity ? original : null,
      value: null,
      descent: null,
      multiplierPrice: null,
      reason: "tightening-unresolved",
    };
    const objective: IAutoMovieSimplexAtom = rows[0]!;
    if (objective.indices.length !== objective.values.length)
      throw new Error("camera-sqp: admitted physical objective required");
    let slope: number = 0;
    for (let at: number = 0; at < objective.indices.length; at++) {
      const axis: number = objective.indices[at]!,
        coefficient: number = objective.values[at]!;
      if (axis < 0 || axis >= mixed.length)
        throw new Error("camera-sqp: physical objective coordinates required");
      slope += coefficient * mixed[axis]!;
    }
    const descent: number = -slope;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    const unbounded: boolean = Math.abs(descent) === Infinity;
    result.descent = unbounded ? null : descent;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (original <= 0 || original === Infinity) return result;
    if (descent <= 0 || unbounded) {
      result.reason = "descent-unresolved";
      return result;
    }
    let price: number = 0,
      previous: number = 0;
    for (let at: number = 0; at < selected.length; at++) {
      const index: number = selected[at]!,
        multiplier: number = multipliers[at]!;
      if (index <= previous || index >= rows.length || multiplier < 0)
        throw new Error("camera-sqp: ordered original correction dual required");
      previous = index;
      const row: IAutoMovieSimplexAtom = rows[index]!;
      if (row.indices.length !== row.values.length)
        throw new Error("camera-sqp: admitted physical correction row required");
      let norm: number = 0;
      for (let entry: number = 0; entry < row.values.length; entry++) {
        const axis: number = row.indices[entry]!,
          coefficient: number = row.values[entry]!;
        if (axis < 0 || axis >= mixed.length)
          throw new Error("camera-sqp: physical correction row required");
        norm = Math.hypot(norm, coefficient);
      }
      const product: number = multiplier * norm;
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (
        norm <= 0 ||
        norm === Infinity ||
        product === Infinity ||
        (multiplier > 0 && product <= 0)
      ) {
        result.reason = "multiplier-price-unresolved";
        return result;
      }
      price += product;
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (price === Infinity) {
        result.reason = "multiplier-price-unresolved";
        return result;
      }
    }
    result.multiplierPrice = price;
    if (price === 0) {
      result.value = original;
      result.reason = "zero-multiplier-price";
      return result;
    }
    const available: number = Math.sqrt(sqpNorm) * descent,
      cap: number = available / price;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      available <= 0 ||
      available === Infinity ||
      cap <= 0 ||
      cap === Infinity
    ) {
      result.reason = "cap-unresolved";
      return result;
    }
    result.value = Math.min(original, cap);
    result.reason = cap < original ? "objective-cap" : "original-ceiling";
    return result;
  }

  /**
   * Copy a selected original affine dual estimate into fit-owned storage. A
   * null estimate returns null. The copy requires the original width, ordered
   * selected row addresses and nonnegative multipliers. Work is charged before
   * retaining it.
   */
  export function copyUntiltedEstimate(
    estimate: IAutoMovieRecoveryUntiltedEstimate | null,
    width: number,
    rowCount: number,
    charge: (work: number) => void,
  ): IAutoMovieRecoveryUntiltedEstimate | null {
    const count: number = estimate?.selected.length ?? 0;
    const work: number = 64 * (count + 1);
    if (width < 1 || rowCount < 1 || count < 0 || count >= rowCount)
      throw new Error(
        "camera-curvature: bounded borrowed selected count required",
      );
    charge(work);
    if (estimate === null) return null;
    if (
      estimate.width !== width ||
      estimate.rowCount !== rowCount ||
      estimate.multipliers.length !== count
    )
      throw new Error(
        "camera-curvature: unchanged original dual identity required",
      );
    const selected: number[] = [],
      multipliers: number[] = [];
    for (let at: number = 0; at < count; at++) {
      const id: number = estimate.selected[at]!,
        multiplier: number = estimate.multipliers[at]!;
      if (
        id < 1 ||
        id >= rowCount ||
        (at > 0 && id <= estimate.selected[at - 1]!) ||
        multiplier < 0
      )
        throw new Error(
          "camera-curvature: qualified ordered original dual required",
        );
      selected.push(id);
      multipliers.push(multiplier);
    }
    return { width, rowCount, selected, multipliers };
  }

  /**
   * Create two coordinate directions tangent to a near-unit seed translation.
   * The first is the projection of the least-aligned axis, and the second
   * completes its orientation. A translation outside the admitted near-unit
   * gauge throws.
   */
  export function createMapTangent(
    t: readonly [number, number, number],
  ): [number, number, number][] {
    if (Math.abs(Math.hypot(...t) - 1) > 1e-10)
      throw new Error("camera-map: unit seed translation required");
    let least: number = 0;
    for (let at: number = 1; at < 3; at++)
      if (Math.abs(t[at]!) < Math.abs(t[least]!)) least = at;
    const a: [number, number, number] = [0, 0, 0];
    for (let at: number = 0; at < 3; at++)
      a[at] = (at === least ? 1 : 0) - t[at]! * t[least]!;
    const norm: number = Math.hypot(...a);
    for (let at: number = 0; at < 3; at++) a[at] = a[at]! / norm;
    return [
      a,
      [
        t[1] * a[2] - t[2] * a[1],
        t[2] * a[0] - t[0] * a[2],
        t[0] * a[1] - t[1] * a[0],
      ],
    ];
  }

  /**
   * Differentiate the seed update r·normalize(t+Bz) at its current translation,
   * holding the base radius fixed. The two supplied B columns are raw
   * three-component directions. Return two physical derivatives or null when
   * the chart shape or arithmetic is unresolved.
   */
  export function differentiateMapTangent(
    translation: readonly [number, number, number],
    tangent: readonly (readonly [number, number, number])[],
  ): [number, number, number][] | null {
    if (translation.length !== 3 || tangent.length !== 2)
      throw new Error("camera-map-chart: owned seed chart required");
    for (let column: number = 0; column < 2; column++) {
      const row: readonly number[] | undefined = tangent[column];
      if (row === undefined || row.length !== 3)
        throw new Error("camera-map-chart: owned seed chart required");
    }
    const squared: number = Math.hypot(...translation) ** 2;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (squared <= 0 || squared === Infinity) return null;
    const result: [number, number, number][] = tangent.map(
      (row: readonly [number, number, number]): [number, number, number] => {
        const product: number =
          (translation[0] * row[0] +
            translation[1] * row[1] +
            translation[2] * row[2]) /
          squared;
        return [
          row[0] - translation[0] * product,
          row[1] - translation[1] * product,
          row[2] - translation[2] * product,
        ];
      },
    );
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    return result.some((row: readonly number[]): boolean =>
      row.some((value: number): boolean => Math.abs(value) === Infinity),
    )
      ? null
      : result;
  }

  /**
   * Classify an error as a declared numerical refusal when it is a plain Error
   * with a recognized solver message prefix. Use the result in the numerical
   * proposal's catch boundary. Progress callbacks keep their own failure
   * behavior.
   */
  export function isCameraNumericalRefusal(error: unknown): boolean {
    return (
      error instanceof Error &&
      error.name === "Error" &&
      /^(camera-(design|essential|refinement|pose|homography):|singular-matrix:|matrix3:)/.test(
        error.message,
      )
    );
  }

  /**
   * Solve the tilted direction model in a common metric chart. The first sparse
   * row is the objective gradient with zero offset. Each other row supplies an
   * inequality gradient and its original feasible slack. Return the step and
   * multipliers within the stated simplex entry, iteration and work limits.
   */
  export function solveFeasibleDirection(
    width: number,
    rows: readonly IAutoMovieSimplexAtom[],
    tolerance: number,
    budget: IAutoMovieSimplexBudget,
    charge: (work: number) => void = (): void => {},
  ): IAutoMovieRecoveryFeasibleDirection {
    const metadataWork: number = 4 * rows.length;
    if (metadataWork >= budget.maxWork)
      throw new Error("camera-feasible: bounded metadata admission required");
    charge(metadataWork);
    if (
      rows[0]?.offset !== 0 ||
      rows.some((row: IAutoMovieSimplexAtom): boolean => row.offset < 0)
    )
      throw new Error(
        "camera-feasible: objective first and feasible constraint offsets required",
      );
    const certificateWork: number =
      256 *
        rows.reduce(
          (sum: number, row: IAutoMovieSimplexAtom): number =>
            sum + row.indices.length,
          0,
        ) +
      1024 * rows.length +
      128 * width +
      1024;
    if (
      metadataWork + certificateWork >= budget.maxWork ||
      width + 128 >= budget.maxEntries
    )
      throw new Error("camera-feasible: complete certificate work required");
    const solution: IAutoMovieSimplexMinimum =
      AutoMovieEngineMath.minimizeSimplexQuadratic(
        width,
        rows,
        tolerance,
        {
          ...budget,
          maxWork: budget.maxWork - metadataWork - certificateWork,
          maxEntries: budget.maxEntries - width - 128,
        },
        charge,
      );
    charge(certificateWork);
    const reconstruction: IAutoMovieRecoveryFeasibleArithmetic =
      AutoMovieRecoveryCameraMap.measureFeasibleArithmetic(rows, solution);
    const step: number[] = solution.aggregate.map(
      (value: number): number => -value,
    );
    const gamma: number = -solution.minimumPrice;
    // The minimizer transfers this owned array; reuse it for an independent
    // original-QP stationarity reconstruction without another width allocation.
    for (let axis: number = 0; axis < width; axis++)
      solution.aggregate[axis] = step[axis]!;
    let maximumViolation: number = 0,
      complementarity: number = 0,
      arithmeticAllowance: number = 0;
    let stationarityScale: number = step.reduce(
      (maximum: number, value: number): number =>
        Math.max(maximum, Math.abs(value)),
      0,
    );
    let rowsQualified: boolean = true,
      reconstructionRowsQualified: boolean = true;
    for (let at: number = 0; at < rows.length; at++) {
      const row: IAutoMovieSimplexAtom = rows[at]!;
      const slack: number = row.indices.reduce(
        (sum: number, axis: number, entry: number): number =>
          sum + row.values[entry]! * step[axis]!,
        -gamma - row.offset,
      );
      const absoluteTerms: number = row.indices.reduce(
        (total: number, axis: number, entry: number): number =>
          total + Math.abs(row.values[entry]! * step[axis]!),
        Math.abs(gamma) + row.offset,
      );
      const allowance: number =
        64 * Number.EPSILON * (row.indices.length + 1) * absoluteTerms;
      const rowNorm: number = row.values.reduce(
        (total: number, value: number): number =>
          AutoMovieEngineMath.adjacentFloat64(total + Math.abs(value), true),
        0,
      );
      const reconstructionAllowance: number = AutoMovieEngineMath.adjacentFloat64(
        allowance +
          AutoMovieEngineMath.adjacentFloat64(
            AutoMovieEngineMath.adjacentFloat64(
              rowNorm * reconstruction.aggregate,
              true,
            ) + reconstruction.minimumPrice,
            true,
          ),
        true,
      );
      arithmeticAllowance = Math.max(arithmeticAllowance, allowance);
      // An overflowing allowance bounds nothing, so it qualifies no row.
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      rowsQualified &&=
        allowance !== Infinity &&
        reconstructionAllowance !== Infinity &&
        slack <= tolerance + allowance &&
        Math.abs(solution.weights[at]! * slack) <= tolerance + allowance;
      reconstructionRowsQualified &&=
        slack <= tolerance + reconstructionAllowance &&
        Math.abs(solution.weights[at]! * slack) <=
          tolerance +
            AutoMovieEngineMath.adjacentFloat64(
              Math.max(1, solution.weights[at]!) * reconstructionAllowance,
              true,
            );
      let rowMaximum: number = 0;
      for (let entry: number = 0; entry < row.indices.length; entry++) {
        const value: number = solution.weights[at]! * row.values[entry]!;
        solution.aggregate[row.indices[entry]!]! += value;
        rowMaximum = Math.max(rowMaximum, Math.abs(value));
      }
      stationarityScale += rowMaximum;
      maximumViolation = Math.max(maximumViolation, slack);
      complementarity = Math.max(
        complementarity,
        Math.abs(solution.weights[at]! * slack),
      );
    }
    const sum: number = solution.weights.reduce(
      (total: number, value: number): number => total + value,
      0,
    );
    const objective: number = step.reduce(
      (total: number, value: number): number => total + 0.5 * value * value,
      gamma,
    );
    const stationarityResidual: number = solution.aggregate.reduce(
      (maximum: number, value: number): number =>
        Math.max(maximum, Math.abs(value)),
      0,
    );
    const stationarityAllowance: number =
      64 * Number.EPSILON * (rows.length + 1) * stationarityScale;
    const roundoffCandidate: boolean =
      solution.termination === "stalled" &&
      solution.gap <= tolerance + reconstruction.gap;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    function unbounded(value: number): boolean {
      return Math.abs(value) === Infinity;
    }
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    const numericalChecks: boolean =
      !step.some(unbounded) &&
      ![gamma, objective, maximumViolation, complementarity].some(unbounded) &&
      Math.abs(sum - 1) <= 64 * Number.EPSILON * rows.length &&
      stationarityAllowance !== Infinity &&
      stationarityResidual <= tolerance + stationarityAllowance &&
      solution.weights.every((value: number): boolean => value >= 0);
    const gapUpperBound: number = AutoMovieEngineMath.adjacentFloat64(
      solution.gap + reconstruction.gap,
      true,
    );
    return {
      termination: solution.termination,
      step,
      gamma,
      multipliers: solution.weights,
      objective,
      gap: solution.gap,
      maximumViolation,
      complementarity,
      arithmeticAllowance,
      simplexResidual: Math.abs(sum - 1),
      stationarityResidual,
      stationarityAllowance,
      returnedRowsQualified: rowsQualified,
      reconstructionRowsQualified,
      aggregateAllowance: reconstruction.aggregate,
      minimumPriceAllowance: reconstruction.minimumPrice,
      gapAllowance: reconstruction.gap,
      gapUpperBound,
      exactGapTargetMet: gapUpperBound <= tolerance,
      roundoffLimited:
        roundoffCandidate && numericalChecks && reconstructionRowsQualified,
      certified:
        numericalChecks &&
        ((solution.converged && rowsQualified) ||
          (roundoffCandidate && reconstructionRowsQualified)),
      iterations: solution.iterations,
      work: metadataWork + solution.work + certificateWork,
    };
  }

  /**
   * Add a nonnegative charge to one scene ledger category. Joint iterations use
   * the product of the nonnegative fit and per-fit iteration limits, capped at
   * the largest safe integer. Negative or excessive charges throw
   * `RecoverySceneBudget` and keep the prior ledger.
   */
  export function spendSceneWork(
    work: IAutoMovieRecoverySceneWork,
    budget: IAutoMovieRecoveryCameraSceneBudget,
    kind: AutoMovieRecoverySceneWorkKind,
    amount: number,
  ): void {
    const { maxJointFits, maxRefinementIterations } = budget;
    // A negative factor allows no joint iterations, even when two negative caps
    // would multiply to a positive limit.
    const jointIterationLimit: number = Math.min(
      Math.max(0, maxJointFits) * Math.max(0, maxRefinementIterations),
      Number.MAX_SAFE_INTEGER,
    );
    const limits: Record<AutoMovieRecoverySceneWorkKind, number> = {
      cameraAttempts: budget.maxCameraAttempts,
      resectionTrials: budget.maxTotalResectionTrials,
      triangulations: budget.maxTriangulations,
      jointFits: budget.maxJointFits,
      linearWork: budget.maxLinearWork,
      jointIterationAttempts: jointIterationLimit,
    };
    const limit: number = limits[kind];
    const spent: number = work[kind];
    if (amount < 0 || amount > limit - spent) {
      const error: Error = new Error(`camera-scene-budget: ${kind} exhausted`);
      error.name = "RecoverySceneBudget";
      throw error;
    }
    work[kind] += amount;
  }

  /**
   * Validate the original positive column scales for a physical map metric.
   * Supply at least one camera scale and three point scales per point. A
   * missing camera scale, a mis-sized point row and a nonpositive scale throw.
   */
  export function validateMapMetricScales(
    scales: IAutoMovieRecoveryMapMetricScales,
  ): void {
    validateRecoveryMapMetricScales(scales.cameraScales, scales.pointScales);
  }
  /**
   * Validate a sparse physical row over a positive safe integer width. Supply
   * strictly increasing in-range integer column indices, one finite value per
   * index and a finite offset. A width below one, unpaired values and unordered
   * or out-of-range indices throw.
   */
  export function validateMapMetricRow(
    row: IAutoMovieSimplexAtom,
    width: number,
  ): void {
    if (width < 1 || row.indices.length !== row.values.length)
      throw new Error("camera-feasible: matching metric row ownership required");
    for (let at: number = 0; at < row.indices.length; at++) {
      const axis: number = row.indices[at]!;
      if (axis < 0 || axis >= width || (at > 0 && axis <= row.indices[at - 1]!))
        throw new Error("camera-feasible: ordered physical metric row required");
    }
  }
  /**
   * Refine a caller-defined feasible state under bounded full and half trials,
   * model work and its original gates. Use the caller's evaluation, model,
   * retraction and commit callbacks. Optional SQP and adaptive reporting use
   * explicit requests. Termination reports qualified convergence, exhaustion or
   * refusal, with selected diagnostics.
   */
  export function refineFeasibleState<State>(
    problem: IAutoMovieRecoveryFeasibleProblem<State>,
    maxTrials: number,
    tolerance: number,
    directionBudget: IAutoMovieSimplexBudget,
    checkpoint: () => void,
    charge: (work: number) => void,
    acceleration?: IAutoMovieRecoverySqpOptions,
  ): IAutoMovieRecoveryFeasibleFit<State> {
    if (maxTrials < 1 || tolerance <= 0 || tolerance >= 1)
      throw new Error("camera-feasible: termination and trial limits required");
    if (
      problem.requestUntiltedEstimate === true &&
      problem.accepted === undefined
    )
      throw new Error(
        "camera-feasible: requested estimate requires an accepted owner",
      );
    let state: State = problem.initial;
    let cost: number | null = problem.evaluate(state);
    if (cost === null)
      throw new Error("camera-feasible: actual feasible initial state required");
    const initialCost: number = cost;
    let iterations: number = 0,
      acceptedSteps: number = 0,
      directionWork: number = 0;
    let stationarity: number | null = null,
      complementarity: number | null = null;
    let stationarityScale: number | null = null,
      normalKktQualified: boolean = false;
    let objectiveMultiplier: number | null = null;
    let lastDirection: IAutoMovieRecoveryFeasibleDirectionReport | null = null;
    let lastSqp: IAutoMovieRecoverySqpReport | null = null;
    const trials: IAutoMovieRecoveryFeasibleTrials = {
      baseline: 0,
      nominal: 0,
      numerical: 0,
      corrected: 0,
      half: 0,
      qualifiedUnselected: 0,
      infeasible: 0,
      nondecreasing: 0,
      armijo: 0,
      lastFailure: null,
      work: 0,
    };
    let termination: IAutoMovieRecoveryFeasibleFit<State>["termination"] =
      "iteration-budget";
    while (true) {
      const model: IAutoMovieRecoveryFeasibleModel = problem.linearize(state);
      if (
        model.rows.length !== model.physicalRows.length ||
        model.rows.length < 1
      )
        throw new Error(
          "camera-feasible: matching complete metric and physical populations required",
        );
      const metadataWork: number = 4 * model.physicalRows.length;
      charge(metadataWork);
      const physicalWork: number =
        16 *
          model.physicalRows.reduce(
            (sum: number, row: IAutoMovieSimplexAtom): number =>
              sum + row.indices.length,
            0,
          ) +
        8 * model.width +
        16 * model.physicalRows.length +
        32;
      charge(physicalWork);
      const direction: IAutoMovieRecoveryFeasibleDirection =
        AutoMovieRecoveryCameraMap.solveFeasibleDirection(
          model.width,
          model.rows,
          tolerance * tolerance,
          directionBudget,
          charge,
        );
      directionWork += direction.work + physicalWork + metadataWork;
      lastDirection = {
        termination: direction.termination,
        gamma: direction.gamma,
        objective: direction.objective,
        gap: direction.gap,
        maximumViolation: direction.maximumViolation,
        complementarity: direction.complementarity,
        arithmeticAllowance: direction.arithmeticAllowance,
        simplexResidual: direction.simplexResidual,
        stationarityResidual: direction.stationarityResidual,
        stationarityAllowance: direction.stationarityAllowance,
        returnedRowsQualified: direction.returnedRowsQualified,
        reconstructionRowsQualified: direction.reconstructionRowsQualified,
        aggregateAllowance: direction.aggregateAllowance,
        minimumPriceAllowance: direction.minimumPriceAllowance,
        gapAllowance: direction.gapAllowance,
        gapUpperBound: direction.gapUpperBound,
        exactGapTargetMet: direction.exactGapTargetMet,
        roundoffLimited: direction.roundoffLimited,
        certified: direction.certified,
        iterations: direction.iterations,
        work: direction.work,
      };
      objectiveMultiplier = direction.multipliers[0]!;
      const gradient: number[] = new Array<number>(model.width).fill(0);
      let gradientScale: number = 1;
      complementarity = objectiveMultiplier >= Math.sqrt(tolerance) ? 0 : null;
      for (let at: number = 0; at < model.physicalRows.length; at++) {
        const row: IAutoMovieSimplexAtom = model.physicalRows[at]!;
        if (
          row.offset !== model.rows[at]!.offset ||
          row.offset < 0 ||
          row.indices.length !== row.values.length
        )
          throw new Error("camera-feasible: identical feasible offsets required");
        const multiplier: number =
          direction.multipliers[at]! / objectiveMultiplier;
        for (let entry: number = 0; entry < row.indices.length; entry++) {
          const axis: number = row.indices[entry]!;
          if (axis < 0 || axis >= model.width)
            throw new Error("camera-feasible: physical tangent required");
          if (complementarity !== null)
            gradient[axis]! += multiplier * row.values[entry]!;
          if (at === 0)
            gradientScale = Math.max(gradientScale, Math.abs(row.values[entry]!));
        }
        if (complementarity !== null)
          complementarity = Math.max(
            complementarity,
            Math.abs(multiplier * row.offset),
          );
      }
      stationarity =
        complementarity === null
          ? null
          : gradient.reduce(
              (maximum: number, value: number): number =>
                Math.max(maximum, Math.abs(value)),
              0,
            );
      stationarityScale = gradientScale;
      normalKktQualified =
        stationarity !== null &&
        complementarity !== null &&
        stationarity <= tolerance * gradientScale &&
        complementarity <= tolerance;
      // Diagnostics describe this model even when its QP is incomplete. Such a
      // model still cannot supply a successful nonlinear termination or trial.
      if (!direction.certified) {
        termination = "direction-incomplete";
        break;
      }
      if (normalKktQualified) {
        termination = "kkt";
        break;
      }
      if (iterations >= maxTrials) {
        termination = "iteration-budget";
        break;
      }
      const step: number[] = model.fromMetric(direction.step);
      if (step.length !== model.width)
        throw new Error("camera-feasible: physical direction required");
      const slopes: number[] = model.physicalRows.map(
        (row: IAutoMovieSimplexAtom): number =>
          row.indices.reduce(
            (sum: number, axis: number, entry: number): number =>
              sum + row.values[entry]! * step[axis]!,
            0,
          ),
      );
      if (
        direction.gamma >= 0 ||
        direction.objective >= 0 ||
        slopes[0]! >= 0 ||
        model.physicalRows.some(
          (row: IAutoMovieSimplexAtom, at: number): boolean =>
            row.offset === 0 && slopes[at]! >= 0,
        )
      ) {
        termination = "abnormal-or-stalled";
        break;
      }
      let arc: IAutoMovieRecoverySqpArc | null = null;
      let mixedSlope: number = slopes[0]!;
      if (
        acceleration !== undefined &&
        problem.constraintValues !== undefined &&
        maxTrials - iterations >= 2
      ) {
        arc = AutoMovieRecoveryCameraMap.createFeasibleSqpArc(
          model,
          direction.multipliers,
          step,
          tolerance,
          {
            ...acceleration,
            maxWork: Math.max(
              0,
              Math.min(
                acceleration.maxWork,
                directionBudget.maxWork - direction.work,
              ),
            ),
          },
          charge,
        );
        lastSqp = arc.report;
        directionWork += arc.report.work;
        if (arc.step !== null) {
          mixedSlope = model.physicalRows[0]!.indices.reduce(
            (sum: number, axis: number, entry: number): number =>
              sum + model.physicalRows[0]!.values[entry]! * arc!.step![axis]!,
            0,
          );
        }
      }
      const selected: IAutoMovieRecoveryFeasibleTrialSelection<State> =
        AutoMovieRecoveryCameraMap.selectFeasibleTrial(
          problem,
          state,
          cost,
          step,
          slopes[0]!,
          arc,
          mixedSlope,
          maxTrials - iterations,
          trials,
          checkpoint,
          charge,
        );
      iterations += selected.iterations;
      if (!selected.accepted) {
        if (selected.stalled) termination = "abnormal-or-stalled";
        break;
      }
      if (selected.increment === null)
        throw new Error("camera-feasible: selected actual increment required");
      if (problem.requestUntiltedEstimate === true) {
        charge(32);
        directionWork += 32;
        const estimate: IAutoMovieRecoveryUntiltedEstimate | null =
          arc?.report.qualified === true
            ? {
                width: model.width,
                rowCount: model.physicalRows.length,
                selected: arc.selected,
                multipliers: arc.multipliers,
              }
            : null;
        problem.accepted!(
          state,
          selected.increment,
          cost,
          selected.cost,
          estimate,
        );
      } else problem.accepted?.(state, selected.increment, cost, selected.cost);
      state = selected.state;
      cost = selected.cost;
      acceptedSteps++;
    }
    return {
      state,
      converged: termination === "kkt",
      termination,
      iterations,
      acceptedSteps,
      initialCost,
      finalCost: cost,
      tolerance,
      objectiveMultiplier,
      stationarity,
      stationarityScale,
      normalKktQualified,
      complementarity,
      directionWork,
      lastDirection,
      lastSqp,
      trials,
    };
  }

  /**
   * Select a qualified trial from one unchanged optimization base. Try the
   * permitted baseline, mixed, corrected and half candidates under the
   * remaining trial limit. Return the actual chosen increment and gate report.
   * A selected trial alone carries no convergence claim.
   */
  export function selectFeasibleTrial<State>(
    problem: IAutoMovieRecoveryFeasibleProblem<State>,
    state: State,
    cost: number,
    baseline: readonly number[],
    baselineSlope: number,
    arc: IAutoMovieRecoverySqpArc | null,
    mixedSlope: number,
    remaining: number,
    trials: IAutoMovieRecoveryFeasibleTrials,
    checkpoint: () => void,
    charge: (work: number) => void,
  ): IAutoMovieRecoveryFeasibleTrialSelection<State> {
    if (
      remaining < 1 ||
      baseline.length < 1 ||
      baselineSlope >= 0 ||
      (arc !== null && arc.step !== null && mixedSlope >= 0)
    )
      throw new Error(
        "camera-feasible: bounded actual comparison and descent slopes required",
      );
    const trialWork: number = 128 + 12 * baseline.length;
    charge(256);
    trials.work += 256;
    let used: number = 0,
      qualified: number = 0;
    const best: IAutoMovieRecoveryFeasibleCandidate<State>[] = [];
    function evaluate(
      step: readonly number[],
      amount: number,
      correction: readonly number[] | null,
      slope: number,
      path: "baseline" | "nominal" | "numerical" | "corrected" | "half",
    ): IAutoMovieRecoveryFeasibleCandidate<State> {
      if (used >= remaining)
        throw new Error("camera-feasible: actual comparison horizon exceeded");
      checkpoint();
      charge(trialWork);
      trials.work += trialWork;
      used++;
      trials[path]++;
      const increment: number[] = step.map(
        (value: number, at: number): number =>
          correction === null
            ? amount * value
            : amount * value + amount * amount * correction[at]!,
      );
      const trial: State = problem.retract(state, increment);
      const trialCost: number | null = problem.evaluate(trial);
      const candidate: IAutoMovieRecoveryFeasibleCandidate<State> = {
        state: trial,
        cost: trialCost,
        increment,
        qualified:
          trialCost !== null &&
          trialCost < cost &&
          trialCost <= cost + 1e-4 * amount * slope,
      };
      if (candidate.qualified) {
        qualified++;
        if (best.length === 0 || trialCost! < best[0]!.cost!) best[0] = candidate;
      } else if (trialCost === null || trialCost === Infinity) {
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        trials.infeasible++;
        trials.lastFailure = "actual-qualification";
      } else if (trialCost >= cost) {
        trials.nondecreasing++;
        trials.lastFailure = "nondecreasing-cost";
      } else {
        trials.armijo++;
        trials.lastFailure = "armijo";
      }
      return candidate;
    }
    evaluate(baseline, 1, null, baselineSlope, "baseline");
    if (used < remaining && arc !== null && arc.step !== null) {
      const mixed: IAutoMovieRecoveryFeasibleCandidate<State> = evaluate(
        arc.step,
        1,
        null,
        mixedSlope,
        arc.report.numericalMixSupported ? "numerical" : "nominal",
      );
      let acceleratedQualified: boolean = mixed.qualified;
      let correction: number[] | null = null;
      if (!mixed.qualified && used < remaining && arc.correct !== null) {
        const values: number[] | null =
          problem.constraintValues?.(mixed.state, arc.selected) ?? null;
        correction = values === null ? null : arc.correct(values);
        if (values === null) {
          arc.report.correctionAttempted = true;
          arc.report.reason = "trial-constraint-values-unavailable";
        }
        if (correction !== null)
          acceleratedQualified = evaluate(
            arc.step,
            1,
            correction,
            mixedSlope,
            "corrected",
          ).qualified;
      }
      if (acceleratedQualified && used < remaining)
        evaluate(arc.step, 0.5, correction, mixedSlope, "half");
    }
    let amount: number = 0.5;
    let stalled: boolean = false;
    while (best.length === 0 && used < remaining) {
      if (
        amount === 0 ||
        baseline.every((value: number): boolean => amount * value === 0)
      ) {
        stalled = true;
        break;
      }
      evaluate(baseline, amount, null, baselineSlope, "baseline");
      amount *= 0.5;
    }
    const chosen: IAutoMovieRecoveryFeasibleCandidate<State> | null =
      best[0] ?? null;
    trials.qualifiedUnselected += Math.max(0, qualified - 1);
    return {
      state: chosen === null ? state : chosen.state,
      cost: chosen === null ? cost : chosen.cost!,
      accepted: chosen !== null,
      iterations: used,
      stalled,
      increment: chosen?.increment ?? null,
    };
  }
}

interface ICreateRecoveryCameraMapCandidate {
  landmark: number;
  pixel: [number, number];
  featureIndex: number;
}

interface IRecoveryPoseModelPose {
  rotation: readonly number[];
  translation: readonly [number, number, number];
}

interface IRecoveryInverseCameraChart {
  inverse: readonly number[];
}

interface IRecoveryPoseModel {
  matrix: number[];
  derivatives: number[][];
  tangent: [number, number, number][];
}

/*
 * Whether a projected value overflowed binary64.
 */
// Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
function overflowed(value: number): boolean {
  return Math.abs(value) === Infinity;
}

type RecoverySceneSeedReportObserver = (
  points: number,
  observations: number,
  report: IAutoMovieRecoveryMapJointFit | null,
) => void;

/*
 * Whether a decrease is a number rather than an overflow.
 */
// Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
function bounded(value: number): boolean {
  return Math.abs(value) !== Infinity;
}
