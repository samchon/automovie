import {
  type IAutoMovieRecoveryCameraChartCreation,
  type IAutoMovieRecoveryCameraMapBudget,
  type IAutoMovieRecoveryCameraMapPolicy,
  type IAutoMovieRecoveryCameraPairInput,
  type IAutoMovieRecoveryCameraPointTriangulation,
  type IAutoMovieRecoveryCameraPoseRefinement,
  type IAutoMovieRecoveryCameraPoseSelection,
  type IAutoMovieRecoveryCameraResidualsScore,
  type IAutoMovieRecoveryEpipolarConsensusFitting,
  type IAutoMovieRecoveryEpipolarErrorsMeasurement,
  type IAutoMovieRecoveryEpipolarMatrixCalibrate,
  type IAutoMovieRecoveryEpipolarMatrixFitting,
  type IAutoMovieRecoveryEpipolarModelRefinement,
  type IAutoMovieRecoveryHomographyConsensusFitting,
  type IAutoMovieRecoveryHomographyErrorsMeasurement,
  type IAutoMovieRecoveryHomographyFitting,
  type IAutoMovieRecoveryImagePointsNormalization,
  type IAutoMovieRecoveryMapPose,
  type IAutoMovieRecoveryResectionConsensus,
  type IAutoMovieRecoveryResectionDesign,
  type IAutoMovieRecoveryResectionDesignTrace,
  type IAutoMovieRecoveryResectionRefinement,
  type IAutoMovieRecoveryResectionTrace,
} from "@automovie/interface";

import { calibrateRecoveryEpipolarMatrix as calibrateRecoveryEpipolarMatrixImplementation } from "./internal/calibrateRecoveryEpipolarMatrix";
import { fitRecoveryEpipolarConsensus as fitRecoveryEpipolarConsensusImplementation } from "./internal/fitRecoveryEpipolarConsensus";
import { fitRecoveryEpipolarMatrix as fitRecoveryEpipolarMatrixInternal } from "./internal/fitRecoveryEpipolarMatrix";
import { fitRecoveryHomography as fitRecoveryHomographyInternal } from "./internal/fitRecoveryHomography";
import { fitRecoveryHomographyConsensus as fitRecoveryHomographyConsensusImplementation } from "./internal/fitRecoveryHomographyConsensus";
import { fitRecoveryResectionConsensus as fitRecoveryResectionConsensusImplementation } from "./internal/fitRecoveryResectionConsensus";
import { fitRecoveryResectionDesign as fitRecoveryResectionDesignImplementation } from "./internal/fitRecoveryResectionDesign";
import { measureRecoveryEpipolarErrors as measureRecoveryEpipolarErrorsInternal } from "./internal/measureRecoveryEpipolarErrors";
import { measureRecoveryHomographyErrors as measureRecoveryHomographyErrorsInternal } from "./internal/measureRecoveryHomographyErrors";
import { normalizeRecoveryImagePoints as normalizeRecoveryImagePointsImplementation } from "./internal/normalizeRecoveryImagePoints";
import { refineRecoveryCameraPose as refineRecoveryCameraPoseImplementation } from "./internal/refineRecoveryCameraPose";
import { refineRecoveryEpipolarModel as refineRecoveryEpipolarModelImplementation } from "./internal/refineRecoveryEpipolarModel";
import { refineRecoveryResection as refineRecoveryResectionImplementation } from "./internal/refineRecoveryResection";
import { requiredRecoveryCameraTrials as requiredRecoveryCameraTrialsImplementation } from "./internal/requiredRecoveryCameraTrials";
import { sampleRecoveryCameraIndices as sampleRecoveryCameraIndicesImplementation } from "./internal/sampleRecoveryCameraIndices";
import { scoreRecoveryCameraResiduals as scoreRecoveryCameraResidualsInternal } from "./internal/scoreRecoveryCameraResiduals";
import { selectRecoveryCameraPose as selectRecoveryCameraPoseImplementation } from "./internal/selectRecoveryCameraPose";
import { triangulateRecoveryCameraPoint as triangulateRecoveryCameraPointImplementation } from "./internal/triangulateRecoveryCameraPoint";

/** Public camera-model fitting and residual measurement operations. */
export namespace AutoMovieRecoveryCameraGeometry {
  /**
   * Fit a normalized algebraic fundamental matrix from at least eight paired
   * image points in pixel-centre coordinates. Return a rank-two row-major
   * matrix and the original normalized design ratio. Mismatched pairs,
   * unresolved rank and nonrepresentable scale throw.
   */
  export function fitEpipolarMatrix(
    first: readonly (readonly [number, number])[],
    second: readonly (readonly [number, number])[],
    minimumRatio: number,
    maxSweeps: number,
  ): IAutoMovieRecoveryEpipolarMatrixFitting.IResult {
    return fitRecoveryEpipolarMatrixInternal(
      first,
      second,
      minimumRatio,
      maxSweeps,
    );
  }

  /**
   * Fit a normalized homography from at least four paired pixel-centre
   * observations. Return its forward and inverse row-major matrices and
   * original-design singular ratio. Mismatched pairs, degenerate design and an
   * unresolved inverse throw.
   */
  export function fitHomography(
    first: readonly (readonly [number, number])[],
    second: readonly (readonly [number, number])[],
    minimumRatio: number,
    maxSweeps: number,
  ): IAutoMovieRecoveryHomographyFitting.IResult {
    return fitRecoveryHomographyInternal(
      first,
      second,
      minimumRatio,
      maxSweeps,
    );
  }

  /**
   * Measure signed Sampson residual and mean two-sided point-to-line distance
   * in pixels for each pair of observations. The result keeps input order. A
   * missing or unrepresentable line or residual returns null. Mismatched
   * observations and algebra shape failures throw.
   */
  export function measureEpipolarErrors(
    matrix: readonly number[],
    first: readonly (readonly [number, number])[],
    second: readonly (readonly [number, number])[],
  ): IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult {
    return measureRecoveryEpipolarErrorsInternal(matrix, first, second);
  }

  /**
   * Measure the RMS of forward and backward pixel transfer distances for
   * corresponding observations. Each result uses the original pair's index. An
   * undefined projective transfer returns null. Different point counts throw.
   */
  export function measureHomographyErrors(
    model: IAutoMovieRecoveryHomographyErrorsMeasurement.IModel,
    first: readonly (readonly [number, number])[],
    second: readonly (readonly [number, number])[],
  ): (number | null)[] {
    return measureRecoveryHomographyErrorsInternal(model, first, second);
  }

  /**
   * Keep finite residuals whose magnitude is at most the supplied positive
   * finite pixel threshold. Return their original indices, median and 90th
   * percentile. Empty support has null quantiles. An invalid threshold throws.
   */
  export function scoreCameraResiduals(
    residuals: readonly (number | null)[],
    thresholdPx: number,
  ): IAutoMovieRecoveryCameraResidualsScore.IResult {
    return scoreRecoveryCameraResidualsInternal(residuals, thresholdPx);
  }

  /**
   * Return the conditional RANSAC trial count for a uniform unique-index sample
   * at confidence strictly between zero and one. Supply safe integer
   * population, inlier and sample counts. A full-inlier population may need one
   * trial. Impossible support or an unrepresentable count returns infinity.
   */
  export function requiredCameraTrials(
    population: number,
    inliers: number,
    sampleSize: number,
    confidence: number,
  ): number {
    return requiredRecoveryCameraTrialsImplementation(
      population,
      inliers,
      sampleSize,
      confidence,
    );
  }

  /**
   * Refine a calibrated epipolar candidate under its pixel support policy. Run
   * at most three fixed-inlier refits. Report qualified convergence only after
   * the inlier population stabilizes and its local fit terminates.
   */
  export function refineEpipolarModel(
    matrix: readonly number[],
    initialScore: IAutoMovieRecoveryCameraResidualsScore.IResult,
    firstPoints: readonly (readonly [number, number])[],
    secondPoints: readonly (readonly [number, number])[],
    first: IAutoMovieRecoveryCameraChartCreation.IResult,
    second: IAutoMovieRecoveryCameraChartCreation.IResult,
    policy: IAutoMovieRecoveryCameraPairInput["policy"],
    budget: IAutoMovieRecoveryCameraPairInput["budget"],
  ): IAutoMovieRecoveryEpipolarModelRefinement.IResult {
    return refineRecoveryEpipolarModelImplementation(
      matrix,
      initialScore,
      firstPoints,
      secondPoints,
      first,
      second,
      policy,
      budget,
    );
  }

  /**
   * Draw a reproducible ordered subset without replacement from a discrete
   * population. Supply its positive size, a supported sample size, a 32-bit
   * unsigned seed, an integer model domain and a nonnegative integer trial
   * identity. Malformed sample identities throw.
   */
  export function sampleCameraIndices(
    population: number,
    sampleSize: number,
    seed: number,
    domain: number,
    trial: number,
  ): number[] {
    return sampleRecoveryCameraIndicesImplementation(
      population,
      sampleSize,
      seed,
      domain,
      trial,
    );
  }

  /**
   * Evaluate all four calibrated relative-pose branches on the same nonempty
   * image correspondence set. Return the branch with most positive-depth
   * points, its support and parallax in radians. Equal highest counts leave an
   * explicit ambiguity. Empty or mismatched pairs throw.
   */
  export function selectCameraPose(
    fundamental: readonly number[],
    firstPoints: readonly (readonly [number, number])[],
    secondPoints: readonly (readonly [number, number])[],
    first: IAutoMovieRecoveryCameraChartCreation.IResult,
    second: IAutoMovieRecoveryCameraChartCreation.IResult,
    minimumDesignRatio: number,
    maxSweeps: number,
  ): IAutoMovieRecoveryCameraPoseSelection.IResult {
    return selectRecoveryCameraPoseImplementation(
      fundamental,
      firstPoints,
      secondPoints,
      first,
      second,
      minimumDesignRatio,
      maxSweeps,
    );
  }

  /**
   * Project a pixel fundamental matrix onto the essential manifold of the
   * supplied pinhole charts. Return the pixel-space projection and four
   * relative poses from the first camera to the second. Translations use a unit
   * baseline. Unresolved singular directions throw.
   */
  export function calibrateEpipolarMatrix(
    fundamental: readonly number[],
    first: IAutoMovieRecoveryCameraChartCreation.IResult,
    second: IAutoMovieRecoveryCameraChartCreation.IResult,
    maxSweeps: number,
  ): IAutoMovieRecoveryEpipolarMatrixCalibrate.IResult {
    return calibrateRecoveryEpipolarMatrixImplementation(
      fundamental,
      first,
      second,
      maxSweeps,
    );
  }

  /**
   * Fit calibrated epipolar support from at least eight tentative pixel pairs
   * under the supplied calibrated charts, trial limits and pixel gate. Report
   * finite support, numerical refusals and whether the conditional trial target
   * was met. The result remains conditional on the observations.
   */
  export function fitEpipolarConsensus(
    firstPoints: readonly (readonly [number, number])[],
    secondPoints: readonly (readonly [number, number])[],
    first: IAutoMovieRecoveryCameraChartCreation.IResult,
    second: IAutoMovieRecoveryCameraChartCreation.IResult,
    policy: IAutoMovieRecoveryCameraPairInput["policy"],
    budget: IAutoMovieRecoveryCameraPairInput["budget"],
    checkpoint: (completed: number, total: number) => void,
  ): IAutoMovieRecoveryEpipolarConsensusFitting.IResult {
    return fitRecoveryEpipolarConsensusImplementation(
      firstPoints,
      secondPoints,
      first,
      second,
      policy,
      budget,
      checkpoint,
    );
  }

  /**
   * Test a homography explanation over the existing epipolar inlier population.
   * Transfer residuals use pixels. Report whether the forbidden overlap was
   * found and whether search met its conditional trial target. At least four
   * paired observations are required.
   */
  export function fitHomographyConsensus(
    first: readonly (readonly [number, number])[],
    second: readonly (readonly [number, number])[],
    policy: IAutoMovieRecoveryCameraPairInput["policy"],
    budget: IAutoMovieRecoveryCameraPairInput["budget"],
    checkpoint: (completed: number, total: number) => void,
  ): IAutoMovieRecoveryHomographyConsensusFitting.IResult {
    return fitRecoveryHomographyConsensusImplementation(
      first,
      second,
      policy,
      budget,
      checkpoint,
    );
  }

  /**
   * Register one calibrated view against distinct existing landmarks in their
   * map gauge. Pixel residuals use the supplied threshold and intrinsics.
   * Return a candidate pose and reasons if the support, local fit or
   * conditional trial target fails. The optional proposal observer runs once
   * per draw; observer exceptions propagate.
   */
  export function fitResectionConsensus(
    points: readonly (readonly [number, number, number])[],
    pixels: readonly (readonly [number, number])[],
    intrinsic: readonly number[],
    inverse: readonly number[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraMapBudget,
    checkpoint: () => void,
    onProposal?: (() => void) | undefined,
    onTrace?: ((event: IAutoMovieRecoveryResectionTrace) => void) | undefined,
  ): IAutoMovieRecoveryResectionConsensus {
    return fitRecoveryResectionConsensusImplementation(
      points,
      pixels,
      intrinsic,
      inverse,
      policy,
      budget,
      checkpoint,
      onProposal,
      onTrace,
    );
  }

  /**
   * Initialize a calibrated camera from at least six nonplanar world points and
   * paired pixel observations. The pose uses the supplied world gauge. An
   * optional trace receives completed normalization and factorization evidence.
   * Planar or unresolved designs throw.
   */
  export function fitResectionDesign(
    points: readonly (readonly [number, number, number])[],
    pixels: readonly (readonly [number, number])[],
    inverse: readonly number[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraMapBudget,
    trace?: IAutoMovieRecoveryResectionDesignTrace,
  ): IAutoMovieRecoveryResectionDesign {
    return fitRecoveryResectionDesignImplementation(
      points,
      pixels,
      inverse,
      policy,
      budget,
      trace,
    );
  }

  /**
   * Refine one calibrated camera against fixed world landmarks and paired pixel
   * observations. Angular increments are in radians and translation is additive
   * in the map gauge. Use the supplied pixel-error scales and work limits.
   * Invalid inputs or a nonpositive initial depth throw.
   */
  export function refineResection(
    initial: IAutoMovieRecoveryMapPose,
    points: readonly (readonly [number, number, number])[],
    pixels: readonly (readonly [number, number])[],
    intrinsic: readonly number[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraMapBudget,
    checkpoint: () => void,
  ): IAutoMovieRecoveryResectionRefinement.IResult {
    return refineRecoveryResectionImplementation(
      initial,
      points,
      pixels,
      intrinsic,
      policy,
      budget,
      checkpoint,
    );
  }

  /**
   * Refine one calibrated relative pose on an unchanged paired pixel subset.
   * The soft-L1 scale uses pixels, rotation increments use radians, and
   * translation stays on the unit sphere. Return the accepted local pose and
   * termination. Unresolved original rank or invalid chart data throws.
   */
  export function refineCameraPose(
    initial: IAutoMovieRecoveryCameraPoseRefinement.IInitial,
    firstPoints: readonly (readonly [number, number])[],
    secondPoints: readonly (readonly [number, number])[],
    first: IAutoMovieRecoveryCameraChartCreation.IResult,
    second: IAutoMovieRecoveryCameraChartCreation.IResult,
    policy: IAutoMovieRecoveryCameraPoseRefinement.IPolicy,
  ): IAutoMovieRecoveryCameraPoseRefinement.IResult {
    return refineRecoveryCameraPoseImplementation(
      initial,
      firstPoints,
      secondPoints,
      first,
      second,
      policy,
    );
  }

  /**
   * Centre a nonempty pixel-point population and scale its mean Euclidean
   * distance to sqrt(2). Return normalized coordinates and a row-major
   * similarity transform. Coincident or unrepresentable charts throw.
   */
  export function normalizeImagePoints(
    points: readonly (readonly [number, number])[],
  ): IAutoMovieRecoveryImagePointsNormalization.IResult {
    return normalizeRecoveryImagePointsImplementation(points);
  }

  /**
   * Triangulate a calibrated observation pair in the first camera's
   * unit-baseline gauge. Return coordinates, depths, parallax in radians and
   * pixel reprojection error for a representable point. Finite points behind a
   * camera remain marked nonpositive. Unresolved rays, rank, homogeneous weight
   * or measured error return null.
   */
  export function triangulateCameraPoint(
    firstPoint: readonly [number, number],
    secondPoint: readonly [number, number],
    first: IAutoMovieRecoveryCameraChartCreation.IResult,
    second: IAutoMovieRecoveryCameraChartCreation.IResult,
    pose: IAutoMovieRecoveryCameraPointTriangulation.IPose,
    minimumDesignRatio: number,
    maxSweeps: number,
  ): IAutoMovieRecoveryCameraPointTriangulation.IResult {
    return triangulateRecoveryCameraPointImplementation(
      firstPoint,
      secondPoint,
      first,
      second,
      pose,
      minimumDesignRatio,
      maxSweeps,
    );
  }
}
