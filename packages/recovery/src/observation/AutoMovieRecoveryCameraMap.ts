import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
  IAutoMovieSimplexAtom,
  IAutoMovieSimplexMinimum,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  AutoMovieRecoveryMapCameraFreedom,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryCameraPairAdmission,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryFeasibleArithmetic,
  IAutoMovieRecoveryFeasibleDiagnostics,
  IAutoMovieRecoveryFeasibleDirection,
  IAutoMovieRecoveryFeasibleFit,
  IAutoMovieRecoveryFeasibleMapLinearization,
  IAutoMovieRecoveryFeasibleModel,
  IAutoMovieRecoveryFeasibleProblem,
  IAutoMovieRecoveryFeasibleTrialSelection,
  IAutoMovieRecoveryFeasibleTrials,
  IAutoMovieRecoveryImageDirectionSolverCreation,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageFeaturesMatching,
  IAutoMovieRecoveryLimitedFit,
  IAutoMovieRecoveryLimitedProblem,
  IAutoMovieRecoveryMapCurvatureBlocks,
  IAutoMovieRecoveryMapCurvatureFit,
  IAutoMovieRecoveryMapDesignFactor,
  IAutoMovieRecoveryMapDesignFit,
  IAutoMovieRecoveryMapJointBlock,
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
  IAutoMovieRecoveryRegularizationUpdate,
  IAutoMovieRecoveryRelativePoseStep,
  IAutoMovieRecoverySceneCandidate,
  IAutoMovieRecoverySceneCheckpoint,
  IAutoMovieRecoverySceneCheckpointTrace,
  IAutoMovieRecoverySceneGrowth,
  IAutoMovieRecoveryScenePointEvaluation,
  IAutoMovieRecoverySceneRegistration,
  IAutoMovieRecoverySceneWork,
  IAutoMovieRecoverySqpArc,
  IAutoMovieRecoverySqpMix,
  IAutoMovieRecoverySqpOptions,
  IAutoMovieRecoverySqpTightening,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
  IAutoMovieRecoveryUntiltedEstimate,
} from "../internal/contracts";

import type {
  IRecoveryInverseCameraChart,
} from "../internal/camera-calibration/IRecoveryInverseCameraChart";
import type {
  IRecoveryPoseModel,
} from "../internal/camera-calibration/IRecoveryPoseModel";
import type {
  IRecoveryPoseModelPose,
} from "../internal/camera-calibration/IRecoveryPoseModelPose";
import {
  createRecoveryCameraChart,
} from "../internal/camera-calibration/createRecoveryCameraChart";
import {
  createRecoveryImageDirectionSolver,
} from "../internal/camera-calibration/createRecoveryImageDirectionSolver";
import {
  createRecoveryMapTangent,
} from "../internal/camera-calibration/createRecoveryMapTangent";
import {
  createRecoveryPoseModel,
} from "../internal/camera-calibration/createRecoveryPoseModel";
import {
  differentiateRecoveryMapProjection,
} from "../internal/camera-calibration/differentiateRecoveryMapProjection";
import {
  differentiateRecoveryMapTangent,
} from "../internal/camera-calibration/differentiateRecoveryMapTangent";
import {
  isRecoveryMapIdentityGauge,
} from "../internal/camera-calibration/isRecoveryMapIdentityGauge";
import {
  projectRecoveryMapPoint,
} from "../internal/camera-calibration/projectRecoveryMapPoint";
import { stepRecoveryMapPose } from "../internal/camera-calibration/stepRecoveryMapPose";
import {
  stepRecoveryMapSeedPose,
} from "../internal/camera-calibration/stepRecoveryMapSeedPose";
import {
  stepRecoveryRelativePose,
} from "../internal/camera-calibration/stepRecoveryRelativePose";
import {
  chooseRecoverySqpTightening,
} from "../internal/camera-constraints/chooseRecoverySqpTightening";
import {
  createRecoveryFeasibleDiagnostics,
} from "../internal/camera-constraints/createRecoveryFeasibleDiagnostics";
import {
  createRecoveryFeasibleSqpArc,
} from "../internal/camera-constraints/createRecoveryFeasibleSqpArc";
import {
  measureRecoveryFeasibleArithmetic,
} from "../internal/camera-constraints/measureRecoveryFeasibleArithmetic";
import {
  mixRecoveryFeasibleSqpStep,
} from "../internal/camera-constraints/mixRecoveryFeasibleSqpStep";
import {
  predictRecoveryMapDecrease,
} from "../internal/camera-constraints/predictRecoveryMapDecrease";
import {
  refineRecoveryFeasibleState,
} from "../internal/camera-constraints/refineRecoveryFeasibleState";
import {
  selectRecoveryFeasibleTrial,
} from "../internal/camera-constraints/selectRecoveryFeasibleTrial";
import {
  solveRecoveryFeasibleDirection,
} from "../internal/camera-constraints/solveRecoveryFeasibleDirection";
import {
  admitRecoveryCameraMap,
} from "../internal/camera-estimation/admitRecoveryCameraMap";
import {
  admitRecoveryCameraPair,
} from "../internal/camera-estimation/admitRecoveryCameraPair";
import {
  admitRecoveryCameraScene,
} from "../internal/camera-estimation/admitRecoveryCameraScene";
import {
  createRecoveryCameraEstimate,
} from "../internal/camera-estimation/createRecoveryCameraEstimate";
import {
  createRecoveryCameraMap,
} from "../internal/camera-estimation/createRecoveryCameraMap";
import {
  createRecoveryCameraScene,
} from "../internal/camera-estimation/createRecoveryCameraScene";
import {
  collectRecoverySceneSupport,
} from "../internal/camera-scene/collectRecoverySceneSupport";
import {
  completeRecoverySceneCheckpoint,
} from "../internal/camera-scene/completeRecoverySceneCheckpoint";
import {
  describeRecoverySceneRegistration,
} from "../internal/camera-scene/describeRecoverySceneRegistration";
import {
  evaluateRecoveryScenePoint,
} from "../internal/camera-scene/evaluateRecoveryScenePoint";
import {
  growRecoverySceneLandmarks,
} from "../internal/camera-scene/growRecoverySceneLandmarks";
import type { IRecoveryMapSize } from "../internal/camera-sparse-fit/IRecoveryMapSize";
import type { IRecoveryMapStorage } from "../internal/camera-sparse-fit/IRecoveryMapStorage";
import {
  assembleRecoveryMapCurvature,
} from "../internal/camera-sparse-fit/assembleRecoveryMapCurvature";
import {
  createRecoveryMapMetric,
} from "../internal/camera-sparse-fit/createRecoveryMapMetric";
import {
  createRecoveryMapTriangularMetric,
} from "../internal/camera-sparse-fit/createRecoveryMapTriangularMetric";
import { estimateRecoveryMapStorage } from "../internal/camera-sparse-fit/estimateRecoveryMapStorage";
import {
  factorRecoveryMapCurvature,
} from "../internal/camera-sparse-fit/factorRecoveryMapCurvature";
import {
  factorRecoveryMapDesign,
} from "../internal/camera-sparse-fit/factorRecoveryMapDesign";
import {
  factorRecoveryMapMetric,
} from "../internal/camera-sparse-fit/factorRecoveryMapMetric";
import {
  linearizeRecoveryFeasibleMap,
} from "../internal/camera-sparse-fit/linearizeRecoveryFeasibleMap";
import {
  linearizeRecoveryPoseResiduals,
} from "../internal/camera-sparse-fit/linearizeRecoveryPoseResiduals";
import {
  prepareRecoveryMapJointBlocks,
} from "../internal/camera-sparse-fit/prepareRecoveryMapJointBlocks";
import {
  refineRecoveryCameraMap,
} from "../internal/camera-sparse-fit/refineRecoveryCameraMap";
import { scaleRecoveryCameraMap } from "../internal/camera-sparse-fit/scaleRecoveryCameraMap";
import {
  solveRecoveryMapDesign,
} from "../internal/camera-sparse-fit/solveRecoveryMapDesign";
import {
  solveRecoveryMapJointStep,
} from "../internal/camera-sparse-fit/solveRecoveryMapJointStep";
import {
  updateRecoveryRegularization,
} from "../internal/camera-sparse-fit/updateRecoveryRegularization";
import {
  validateRecoveryMapMetricRow,
} from "../internal/camera-sparse-fit/validateRecoveryMapMetricRow";
import {
  validateRecoveryMapMetricScaleSet,
} from "../internal/camera-sparse-fit/validateRecoveryMapMetricScaleSet";
import { refineRecoveryLimitedState } from "../internal/least-squares/refineRecoveryLimitedState";
import { readRecoverySolverRefusal } from "../internal/operation-results/readRecoverySolverRefusal";

/**
 * Estimates and refines calibrated camera maps.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryCameraMap {
  /**
   * Admits two or more fixed RGB8 views with unique identities and corrected
   * calibration.
   *
   * Returns charts in input order. Any two views have a seed cap within the
   * total pixel cap. Invalid views or unrepresentable chart arithmetic
   * return an admission finding before extraction. A setting without a meaning
   * is assumed and named beside the charts.
   */
  export function admitCameraMap(
    input: IAutoMovieRecoveryCameraMapInput,
  ): IAutoMovieResult<IAutoMovieRecoveryCameraChartCreation.IResult[], IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryCameraChartCreation.IResult[] | null> {
    return admitRecoveryCameraMap(input);
  }

  /**
   * Admit exactly two fixed RGB8 views with unique identities under one
   * asserted scene. Return their row-major pinhole matrices and analytic
   * inverses in source order, with the total pixel count. Invalid provenance,
   * raster size or chart arithmetic prevent extraction and return an admission
   * finding. A setting without a meaning is assumed and named beside the charts.
   */
  export function admitCameraPair(
    input: IAutoMovieRecoveryCameraPairInput,
  ): IAutoMovieResult<IAutoMovieRecoveryCameraPairAdmission.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryCameraPairAdmission.IResult | null> {
    return admitRecoveryCameraPair(input);
  }

  /**
   * Admit at least two fixed RGB8 views within the scene's view cap, and return
   * supplied corrected pinhole charts in source order. The named seed pair, or
   * any two views, have a separate pixel cap. Invalid view metadata,
   * aggregate pixels or chart arithmetic prevent extraction and return an
   * admission finding. A setting without a meaning is assumed and named beside
   * the charts.
   */
  export function admitCameraScene(
    input: IAutoMovieRecoveryCameraSceneInput,
  ): IAutoMovieResult<IAutoMovieRecoveryCameraChartCreation.IResult[], IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryCameraChartCreation.IResult[] | null> {
    return admitRecoveryCameraScene(input);
  }

  /**
   * Construct row-major pinhole calibration and analytic inverse from admitted
   * focal lengths, skew and principal point in pixels. Integer coordinates
   * identify pixel centres. Nonpositive focal lengths or pixel increments lost
   * in the binary64 round trip return an admission finding.
   */
  export function createCameraChart(
    view: IAutoMovieRecoveryCameraPairInput["views"][number],
  ): IAutoMovieResult<IAutoMovieRecoveryCameraChartCreation.IResult, IAutoMovieRecoveryError.IAdmission, null> {
    return createRecoveryCameraChart(view);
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
    checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
  ): IAutoMovieResult<IAutoMovieRecoveryCameraPairEstimate, IAutoMovieRecoveryError, IAutoMovieRecoveryCameraPairEstimate | null> {
    return createRecoveryCameraEstimate(
      input,
      features,
      matches,
      charts,
      checkpoint,
    );
  }

  /**
   * Builds a sparse map from two or more calibrated views and their feature
   * pairs.
   *
   * Works and answers as {@link createCameraScene}.
   */
  export function createCameraMap(
    input: IAutoMovieRecoveryCameraMapInput,
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    pairs: readonly IAutoMovieRecoveryTrackPair[],
    descriptorComparisons: number,
    checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
  ): IAutoMovieResult<IAutoMovieRecoveryCameraSceneEstimate, IAutoMovieRecoveryError, IAutoMovieRecoveryCameraSceneEstimate | null> {
    return createRecoveryCameraMap(
      input,
      features,
      charts,
      pairs,
      descriptorComparisons,
      checkpoint,
    );
  }

  /**
   * Grows sparse components from globally linked calibrated observations.
   *
   * Supply the matches of any view pairs. The pair that fixes its points best,
   * or the one the input names, sets the gauge. Views without a common point
   * form components of their own. `withinPixelLimit` keeps every observation
   * of the joint fits within the pixel limit of the policy. Failed candidates
   * retain the prior component.
   */
  export function createCameraScene(
    input: IAutoMovieRecoveryCameraSceneInput,
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    pairs: readonly IAutoMovieRecoveryTrackPair[],
    descriptorComparisons: number,
    checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
    withinPixelLimit?: boolean | undefined,
  ): IAutoMovieResult<
    IAutoMovieRecoveryCameraSceneEstimate,
    IAutoMovieRecoveryError,
    IAutoMovieRecoveryCameraSceneEstimate | null
  > {
    return createRecoveryCameraScene(
      input,
      features,
      charts,
      pairs,
      descriptorComparisons,
      checkpoint,
      withinPixelLimit,
    );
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
    return createRecoveryImageDirectionSolver(directions, minimumRatio);
  }

  /**
   * Build the pixel epipolar matrix and five local derivatives from the
   * direction of a two-view translation. Rotation acts on the left in radians.
   * The returned tangent basis gives the two dimensionless translation
   * increments. A zero translation throws.
   */
  export function createPoseModel(
    pose: IRecoveryPoseModelPose,
    first: IRecoveryInverseCameraChart,
    second: IRecoveryInverseCameraChart,
  ): IRecoveryPoseModel {
    return createRecoveryPoseModel(pose, first, second);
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
    return linearizeRecoveryPoseResiduals(model, first, second);
  }

  /**
   * Projects a world point into calibrated pixels.
   *
   * Camera Jacobian columns use camera-frame left rotation in radians and
   * additive translation. Point columns use world coordinates. Nonpositive
   * depth returns `null` . Unrepresentable arithmetic throws.
   */
  export function projectMapPoint(
    pose: IAutoMovieRecoveryMapPose,
    point: Readonly<AutoMovieVector3Tuple>,
    intrinsic: readonly number[],
  ): IAutoMovieRecoveryMapProjection | null {
    return projectRecoveryMapPoint(pose, point, intrinsic);
  }

  /**
   * Refines registered cameras and landmarks against fixed pixel observations.
   *
   * Without `freedoms` keep the first pose at identity and the second at unit
   * distance. Known cameras are `fixed` and may stand in any frame. Outliers
   * are left to the soft loss of the policy. `withinPixelLimit` keeps every
   * observation within the pixel limit of the policy instead, and every landmark
   * accepted that the first map within the limit has accepted. A fit that ends
   * without convergence returns the best map it reached, and its report says
   * why it ended. The checkpoint is
   * asked before every model and trial and can cancel the fit. A fit above the
   * memory limits of the budget is refused before it allocates. Invalid population and gauge throw.
   */
  export function refineCameraMap(
    initialPoses: readonly IAutoMovieRecoveryMapPose[],
    initialLandmarks: readonly IAutoMovieRecoveryMapLandmark[],
    intrinsics: readonly (readonly number[])[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraMapBudget,
    checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
    withinPixelLimit?: boolean | undefined,
    freedoms?: readonly AutoMovieRecoveryMapCameraFreedom[] | undefined,
  ): IAutoMovieResult<IAutoMovieRecoveryMapJointResult, IAutoMovieRecoveryError, null> {
    return refineRecoveryCameraMap(
      initialPoses,
      initialLandmarks,
      intrinsics,
      policy,
      budget,
      checkpoint,
      withinPixelLimit,
      freedoms,
    );
  }

  /**
   * States the bytes that one joint fit of a map allocates for its matrices.
   *
   * Ask it before a run to know whether a scene fits into memory.
   */
  export function estimateMapStorage(
    size: IRecoveryMapSize,
  ): IRecoveryMapStorage {
    return estimateRecoveryMapStorage(size);
  }

  /**
   * Gives a camera map the scale of one known length between two landmarks.
   *
   * Pixels do not determine the scale of a map, so every projection stays in
   * place. Unknown or coincident landmarks and a nonpositive length throw.
   */
  export function scaleCameraMap(
    map: IAutoMovieRecoveryMapState,
    first: number,
    second: number,
    length: number,
  ): IAutoMovieRecoveryMapState {
    return scaleRecoveryCameraMap(map, first, second, length);
  }

  /**
   * Solves original least-squares rows for one camera step.
   *
   * Supply the negative residual and a dimensionless minimum design ratio.
   * Damping acts in column-normalized coordinates. Negative damping, unresolved
   * original rank throws.
   */
  export function solveMapDesign(
    design: readonly (readonly number[])[],
    right: readonly number[],
    minimumRatio: number,
    damping: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoveryMapDesignFit {
    return solveRecoveryMapDesign(design, right, minimumRatio, damping, budget);
  }

  /**
   * Computes one joint step from original-design blocks.
   *
   * Supply fixed gauge camera columns and three columns per landmark. Damping
   * must be nonnegative and preserves the original observability requirement.
   */
  export function solveMapJointStep(
    blocks: readonly IAutoMovieRecoveryMapJointBlock[],
    minimumRatio: number,
    damping: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
    retainMetric: boolean | undefined = undefined,
  ): IAutoMovieRecoveryMapJointStep {
    return solveRecoveryMapJointStep(
      blocks,
      minimumRatio,
      damping,
      budget,
      retainMetric,
    );
  }

  /**
   * Applies a five-coordinate update to a relative pose.
   *
   * The first three values rotate left in radians. The last two move along the
   * supplied translation tangents before normalization. Invalid dimensions or a
   * collapsed translation throw.
   */
  export function stepRelativePose(
    pose: IAutoMovieRecoveryRelativePoseStep.IPose,
    tangent: readonly (readonly [number, number, number])[],
    step: readonly number[],
  ): IAutoMovieRecoveryRelativePoseStep.IResult {
    return stepRecoveryRelativePose(pose, tangent, step);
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
    return collectRecoverySceneSupport(landmarks, tracks, viewCount);
  }

  /**
   * Completes a detached candidate scene in the gauge of two registered views.
   *
   * `anchors` names the view at the origin and the one at the unit baseline;
   * without it, they are the first two registered views. Fits the retained
   * component in this gauge. Observers can abort by
   * throwing. Only a qualified result can be committed.
   */
  export function completeSceneCheckpoint(
    initialPoses: readonly (IAutoMovieRecoveryMapPose | null)[],
    initialLandmarks: readonly IAutoMovieRecoveryMapLandmark[],
    tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraSceneBudget,
    work: IAutoMovieRecoverySceneWork,
    checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
    onProposal:
      | AutoMovieRecoveryBudgetCallback.Proposal
      | undefined = undefined,
    onTrace?:
      | ((trace: IAutoMovieRecoverySceneCheckpointTrace) => void)
      | undefined,
    withinPixelLimit?: boolean | undefined,
    anchors?: readonly [number, number] | undefined,
  ): IAutoMovieResult<
    IAutoMovieRecoverySceneCheckpoint,
    IAutoMovieRecoveryError,
    IAutoMovieRecoverySceneCheckpoint | null
  > {
    return completeRecoverySceneCheckpoint(
      initialPoses,
      initialLandmarks,
      tracks,
      charts,
      policy,
      budget,
      work,
      checkpoint,
      onProposal,
      onTrace,
      withinPixelLimit,
      anchors,
    );
  }

  /**
   * Qualifies one landmark in the retained camera gauge.
   *
   * Requires positive depth and the pixel-error limit in every registered view.
   * Compares the largest acute supporting ray angle in radians with the
   * parallax threshold.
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
    return evaluateRecoveryScenePoint(
      point,
      observations,
      poses,
      charts,
      policy,
      observe,
    );
  }

  /**
   * Propose new landmarks and observations from the supplied registered poses.
   * Existing points receive only new positive-depth observations that meet the
   * pixel threshold. A new point must satisfy all of its available registered
   * observations. A spent `maxTriangulations` ends the growth without a value.
   * Duplicate accepted track IDs throw.
   */
  export function growSceneLandmarks(
    tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
    initial: readonly IAutoMovieRecoveryMapLandmark[],
    poses: readonly (IAutoMovieRecoveryMapPose | null)[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraSceneBudget,
    work: IAutoMovieRecoverySceneWork,
    checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
  ): IAutoMovieResult<IAutoMovieRecoverySceneGrowth, IAutoMovieRecoveryError.IInterruption, null> {
    return growRecoverySceneLandmarks(
      tracks,
      initial,
      poses,
      charts,
      policy,
      budget,
      work,
      checkpoint,
    );
  }

  /**
   * Factor the original-design inverse metric for a gauge-fixed camera and
   * point population. Supply nonnegative damping and the original rank floor.
   * Return metric actions in the input's camera-first physical coordinate
   * order. Unresolved original rank throws.
   */
  export function factorMapMetric(
    blocks: readonly IAutoMovieRecoveryMapJointBlock[],
    minimumRatio: number,
    damping: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoveryMapMetricFit {
    return factorRecoveryMapMetric(blocks, minimumRatio, damping, budget);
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
  ): IAutoMovieRecoveryMapMetric {
    return createRecoveryMapMetric(
      triangles,
      reduced,
      pointScales,
      cameraScales,
    );
  }

  /**
   * Binds a point-first upper factor and positive scales to metric actions.
   *
   * Vectors put camera coordinates first. Sparse rows retain original column
   * order. Invalid factors, widths or unresolved actions throw. Optional
   * whitening can decline an unresolved pivot.
   */
  export function createMapTriangularMetric(
    triangles: readonly (readonly (readonly number[])[])[],
    camera: readonly (readonly number[])[],
    pointScales: readonly (readonly number[])[],
    cameraScales: readonly number[],
  ): IAutoMovieRecoveryMapTriangularMetric {
    return createRecoveryMapTriangularMetric(
      triangles,
      camera,
      pointScales,
      cameraScales,
    );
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
    return describeRecoverySceneRegistration(result, support);
  }

  /**
   * Differentiates the current pinhole map in pixels.
   *
   * Use `null` for a six-coordinate camera, an empty tangent for a fixed camera
   * or two directions for the seed sphere. Rotations use radians. Unsupported
   * depth or arithmetic returns `null` .
   */
  export function differentiateMapProjection(
    pose: IAutoMovieRecoveryMapPose,
    point: readonly [number, number, number],
    intrinsic: readonly number[],
    tangent: readonly (readonly [number, number, number])[] | null,
  ): IAutoMovieRecoveryMapLocalCurvature | null {
    return differentiateRecoveryMapProjection(pose, point, intrinsic, tangent);
  }

  /**
   * Factors the original undamped design to measure local observability.
   *
   * Supply finite rows, the corresponding right-hand side, a minimum singular
   * ratio and a sweep limit. Unresolved rank throws.
   */
  export function factorMapDesign(
    design: readonly (readonly number[])[],
    right: readonly number[],
    minimumRatio: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoveryMapDesignFactor {
    return factorRecoveryMapDesign(design, right, minimumRatio, budget);
  }

  /**
   * Test the exact fixed first-camera gauge. Rotation must contain the
   * row-major identity and translation must contain three zeros.
   */
  export function isMapIdentityGauge(
    pose: IAutoMovieRecoveryMapPose,
  ): boolean {
    return isRecoveryMapIdentityGauge(pose);
  }

  /**
   * Prepare the original point blocks and the gauge-fixed reduced camera
   * design. Supply finite observation rows and a positive local rank limit. Return original scales and the factored
   * camera/point inputs. Unresolved original directions or row mismatch throw.
   */
  export function prepareMapJointBlocks(
    blocks: readonly IAutoMovieRecoveryMapJointBlock[],
    minimumRatio: number,
    budget: IAutoMovieRecoveryCameraMapBudget,
    measureGradient: boolean,
  ): IAutoMovieRecoveryMapJointPreparation {
    return prepareRecoveryMapJointBlocks(
      blocks,
      minimumRatio,
      budget,
      measureGradient,
    );
  }

  /**
   * Applies a six-coordinate update to a camera-map pose.
   *
   * The first three values rotate left in radians. The remaining values
   * translate in the camera frame in current reconstruction units. Other widths
   * throw.
   */
  export function stepMapPose(
    pose: IAutoMovieRecoveryMapPose,
    step: readonly number[],
  ): IAutoMovieRecoveryMapPose {
    return stepRecoveryMapPose(pose, step);
  }

  /**
   * Apply a left rotation in radians and two translation coefficients in the
   * supplied seed tangent basis. Bring the changed translation back to its
   * length and return an owned pose. A zero translation or a collapsed
   * direction throws.
   */
  export function stepMapSeedPose(
    pose: IAutoMovieRecoveryMapPose,
    tangent: readonly (readonly [number, number, number])[],
    step: readonly number[],
  ): IAutoMovieRecoveryMapPose {
    return stepRecoveryMapSeedPose(pose, tangent, step);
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
    return updateRecoveryRegularization(
      damping,
      actualDecrease,
      predictedDecrease,
    );
  }

  /**
   * Create two unit directions across a translation of any nonzero length. The
   * first is the projection of the least-aligned axis, and the second completes
   * its orientation. A zero translation throws.
   */
  export function createMapTangent(
    t: readonly [number, number, number],
  ): [number, number, number][] {
    return createRecoveryMapTangent(t);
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
    return differentiateRecoveryMapTangent(translation, tangent);
  }

  /**
   * Tell a stopped solve from a broken contract, a programming error or a
   * failure of a progress callback. Use the result in the catch boundary of a
   * numerical proposal, and rethrow every other error.
   */
  export function isCameraNumericalRefusal(error: unknown): boolean {
    return readRecoverySolverRefusal(error) !== null;
  }

  /**
   * Validate the original positive column scales for a physical map metric.
   * Supply at least one camera scale and three point scales per point. A
   * missing camera scale, a mis-sized point row and a nonpositive scale throw.
   */
  export function validateMapMetricScales(
    scales: IAutoMovieRecoveryMapMetricScales,
  ): void {
    return validateRecoveryMapMetricScaleSet(scales);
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
    return validateRecoveryMapMetricRow(row, width);
  }
  /**
   * Refines a caller's own state by its residuals while its limits hold.
   *
   * The start must lie strictly within every limit, and so does every accepted
   * state. `indifference` is a gain of the objective that does not matter. Zero
   * leaves only the relative tolerance of the objective. The
   * checkpoint is asked before every model and trial and can cancel the fit.
   */
  export function refineWithinLimits<State>(
    problem: IAutoMovieRecoveryLimitedProblem<State>,
    indifference: number,
    maxIterations: number,
    checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
  ): IAutoMovieResult<IAutoMovieRecoveryLimitedFit<State>, IAutoMovieRecoveryError.ICancelled, null> {
    return refineRecoveryLimitedState(
      problem,
      indifference,
      maxIterations,
      checkpoint,
    );
  }

  /**
   * Refines a caller's own state by any objective while its limits hold.
   *
   * It follows feasible directions with halved trials. Use it instead of
   * {@link refineWithinLimits} when the objective is no sum of squares, the
   * start lies on a limit, or the multipliers and stationarity of the end are
   * needed. `acceleration` adds curved steps when the problem states its
   * `constraintValues`. The checkpoint can cancel the fit. The termination
   * tells a stationary point from a spent or stalled search.
   */
  export function refineFeasibleState<State>(
    problem: IAutoMovieRecoveryFeasibleProblem<State>,
    maxTrials: number,
    tolerance: number,
    maxDirectionIterations: number,
    checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
    acceleration?: IAutoMovieRecoverySqpOptions,
  ): IAutoMovieResult<IAutoMovieRecoveryFeasibleFit<State>, IAutoMovieRecoveryError.ICancelled, null> {
    return refineRecoveryFeasibleState<State>(
      problem,
      maxTrials,
      tolerance,
      maxDirectionIterations,
      checkpoint,
      acceleration,
    );
  }

  /**
   * Copy the fixed diagnostic fields of a fit by {@link refineFeasibleState}
   * into an owned JSON-safe report. Preserve unavailable fields as null.
   * Represent each computed nonfinite value with its own string sentinel.
   */
  export function createFeasibleDiagnostics(
    fit: IAutoMovieRecoveryFeasibleFit<unknown>,
  ): IAutoMovieRecoveryFeasibleDiagnostics {
    return createRecoveryFeasibleDiagnostics(fit);
  }

  /**
   * Linearizes the robust objective and retained pixel-error disks.
   *
   * Camera coordinates come before three per landmark. The objective uses
   * squared pixels and constraints are dimensionless. Nonpositive depth,
   * unresolved seed tangent or an already infeasible observation throws.
   */
  export function linearizeFeasibleMap(
    state: IAutoMovieRecoveryMapState,
    intrinsics: readonly (readonly number[])[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
  ): IAutoMovieRecoveryFeasibleMapLinearization {
    return linearizeRecoveryFeasibleMap(state, intrinsics, policy);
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
    return assembleRecoveryMapCurvature(
      state,
      intrinsics,
      policy,
      seed,
      scales,
      damping,
    );
  }

  /**
   * Factor a scaled camera/point arrowhead and check whether its fixed physical
   * rows can be whitened. The result reports an admitted metric and rows, or
   * the unresolved point pivot, camera pivot or row action. The blocks are
   * overwritten by their factors. Malformed shapes throw.
   */
  export function factorMapCurvature(
    blocks: IAutoMovieRecoveryMapCurvatureBlocks,
    cameraScales: readonly number[],
    pointScales: readonly (readonly number[])[],
    physicalRows: readonly IAutoMovieSimplexAtom[],
  ): IAutoMovieRecoveryMapCurvatureFit {
    return factorRecoveryMapCurvature(
      blocks,
      cameraScales,
      pointScales,
      physicalRows,
    );
  }

  /**
   * Predicts the negative change of the undamped robust model in squared
   * pixels.
   *
   * The increment lists camera coordinates before three per landmark. Invalid
   * design dimensions throw. Unrepresentable arithmetic returns `null` .
   */
  export function predictMapDecrease(
    blocks: readonly IAutoMovieRecoveryMapJointBlock[],
    gradient: readonly number[],
    increment: readonly number[],
  ): number | null {
    return predictRecoveryMapDecrease(blocks, gradient, increment);
  }

  /**
   * Solve the tilted direction model in a common metric chart. The first sparse
   * row is the objective gradient with zero offset. Each other row supplies an
   * inequality gradient and its original feasible slack. Return the step and
   * multipliers within the iteration limit, unless the checkpoint cancels.
   */
  export function solveFeasibleDirection(
    width: number,
    rows: readonly IAutoMovieSimplexAtom[],
    tolerance: number,
    maxIterations: number,
    checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint | undefined = undefined,
  ): IAutoMovieResult<IAutoMovieRecoveryFeasibleDirection, IAutoMovieRecoveryError.ICancelled, null> {
    return solveRecoveryFeasibleDirection(
      width,
      rows,
      tolerance,
      maxIterations,
      checkpoint,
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
    return measureRecoveryFeasibleArithmetic(rows, solution);
  }

  /**
   * Tries an affine-QP direction and at most one same-base curvature
   * correction.
   *
   * Positive baseline weights nominate the working set. All original
   * constraints and physical stationarity checks qualify the result. Unresolved
   * actions or gates remain visible in the receipt.
   */
  export function createFeasibleSqpArc(
    model: IAutoMovieRecoveryFeasibleModel,
    weights: readonly number[],
    tilted: readonly number[],
    tolerance: number,
    options: IAutoMovieRecoverySqpOptions,
  ): IAutoMovieRecoverySqpArc {
    return createRecoveryFeasibleSqpArc(
      model,
      weights,
      tilted,
      tolerance,
      options,
    );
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
    return mixRecoveryFeasibleSqpStep(rows, sqp, tilted, nominal);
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
    return chooseRecoverySqpTightening(
      rows,
      selected,
      multipliers,
      mixed,
      sqpNorm,
      mixedNorm,
    );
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
    checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
  ): IAutoMovieResult<IAutoMovieRecoveryFeasibleTrialSelection<State>, IAutoMovieRecoveryError.ICancelled, null> {
    return selectRecoveryFeasibleTrial<State>(
      problem,
      state,
      cost,
      baseline,
      baselineSlope,
      arc,
      mixedSlope,
      remaining,
      trials,
      checkpoint,
    );
  }
}
