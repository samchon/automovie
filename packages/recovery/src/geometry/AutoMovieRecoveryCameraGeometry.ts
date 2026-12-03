import {
  AutoMovieEngineMath,
  AutoMovieEngineMatrix3,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraPointTriangulation,
  IAutoMovieRecoveryCameraPoseRefinement,
  IAutoMovieRecoveryCameraPoseSelection,
  IAutoMovieRecoveryCameraResidualsScore,
  IAutoMovieRecoveryEpipolarConsensusFitting,
  IAutoMovieRecoveryEpipolarErrorsMeasurement,
  IAutoMovieRecoveryEpipolarMatrixCalibrate,
  IAutoMovieRecoveryEpipolarMatrixFitting,
  IAutoMovieRecoveryEpipolarModelRefinement,
  IAutoMovieRecoveryHomographyConsensusFitting,
  IAutoMovieRecoveryHomographyErrorsMeasurement,
  IAutoMovieRecoveryHomographyFitting,
  IAutoMovieRecoveryImagePointsNormalization,
  IAutoMovieRecoveryMapDesignFit,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryPoseModelCreation,
  IAutoMovieRecoveryPoseResidualsLinearize,
  IAutoMovieRecoveryResectionConsensus,
  IAutoMovieRecoveryResectionDesign,
  IAutoMovieRecoveryResectionDesignTrace,
  IAutoMovieRecoveryResectionRefinement,
  IAutoMovieRecoveryResectionScore,
  IAutoMovieRecoveryResectionTrace,
  IAutoMovieSingularDecomposition,
  IAutoMovieSingularMatrixBudget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieRecoveryCameraMap } from "../observation/AutoMovieRecoveryCameraMap";

/*
 * Resolution of the sine between normalized camera rays. Each component is
 * bounded by one. Allow 16 binary64 rounding units for rotation, normalization
 * and the difference of the two products in each cross-product component.
 */
const PARALLEL_RAY_RESOLUTION: number = 16 * Number.EPSILON;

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
    if (first.length !== second.length || first.length < 8)
      throw new Error("camera-design: at least eight paired points required");
    const a: IAutoMovieRecoveryImagePointsNormalization.IResult =
      AutoMovieRecoveryCameraGeometry.normalizeImagePoints(first);
    const b: IAutoMovieRecoveryImagePointsNormalization.IResult =
      AutoMovieRecoveryCameraGeometry.normalizeImagePoints(second);
    const rows: number[][] = a.points.map(
      (point: [number, number], at: number): number[] => {
        const other: [number, number] = b.points[at]!;
        return [
          other[0] * point[0],
          other[0] * point[1],
          other[0],
          other[1] * point[0],
          other[1] * point[1],
          other[1],
          point[0],
          point[1],
          1,
        ];
      },
    );
    const options: IAutoMovieSingularMatrixBudget = {
      maxEntries: Math.max(81, 9 * rows.length),
      maxSweeps,
      orthogonalityTolerance: 1e-12,
    };
    const decomposition: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(rows, options);
    const ratio: number =
      decomposition.singularValues[7]! / decomposition.singularValues[0]!;
    if (decomposition.singularValues[0] === 0 || ratio < minimumRatio)
      throw new Error("camera-design: rank-degenerate eight-point design");
    const homogeneous: number[] = decomposition.rightColumns[8]!;
    const rank: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(
        [
          homogeneous.slice(0, 3),
          homogeneous.slice(3, 6),
          homogeneous.slice(6, 9),
        ],
        options,
      );
    const rankTwo: number[] = new Array<number>(9).fill(0);
    for (let row: number = 0; row < 3; row++)
      for (let column: number = 0; column < 3; column++)
        for (let at: number = 0; at < 2; at++)
          rankTwo[3 * row + column] +=
            rank.singularValues[at]! *
            rank.leftColumns[at]![row]! *
            rank.rightColumns[at]![column]!;
    const matrix: number[] = AutoMovieEngineMatrix3.multiply(
      AutoMovieEngineMatrix3.transpose(b.transform),
      AutoMovieEngineMatrix3.multiply(rankTwo, a.transform),
    );
    const norm: number = Math.hypot(...matrix);
    if (norm <= 0)
      throw new Error("camera-design: nonrepresentable fundamental matrix");
    let anchor: number = 0;
    for (let at: number = 1; at < 9; at++)
      if (Math.abs(matrix[at]!) > Math.abs(matrix[anchor]!)) anchor = at;
    const sign: number = matrix[anchor]! < 0 ? -1 : 1;
    return {
      matrix: matrix.map((value: number): number => (sign * value) / norm),
      designSingularRatio: ratio,
    };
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
    if (first.length !== second.length || first.length < 4)
      throw new Error("camera-homography: at least four paired points required");
    const a: IAutoMovieRecoveryImagePointsNormalization.IResult =
      AutoMovieRecoveryCameraGeometry.normalizeImagePoints(first);
    const b: IAutoMovieRecoveryImagePointsNormalization.IResult =
      AutoMovieRecoveryCameraGeometry.normalizeImagePoints(second);
    const rows: number[][] = [];
    for (let at: number = 0; at < first.length; at++) {
      const x: number = a.points[at]![0],
        y: number = a.points[at]![1];
      const u: number = b.points[at]![0],
        v: number = b.points[at]![1];
      rows.push(
        [-x, -y, -1, 0, 0, 0, u * x, u * y, u],
        [0, 0, 0, -x, -y, -1, v * x, v * y, v],
      );
    }
    const options: IAutoMovieSingularMatrixBudget = {
      maxEntries: Math.max(81, rows.length * 9),
      maxSweeps,
      orthogonalityTolerance: 1e-12,
    };
    const factors: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(rows, options);
    const ratio: number = factors.singularValues[7]! / factors.singularValues[0]!;
    if (factors.singularValues[0] === 0 || ratio < minimumRatio)
      throw new Error("camera-homography: rank-degenerate design");
    // Hartley normalization is a similarity: its inverse can be written directly
    // without a general matrix inverse or fitting any additional observations.
    const bt: number[] = b.transform;
    const inverseTransform: number[] = [
      1 / bt[0]!,
      0,
      -bt[2]! / bt[0]!,
      0,
      1 / bt[4]!,
      -bt[5]! / bt[4]!,
      0,
      0,
      1,
    ];
    const raw: number[] = AutoMovieEngineMatrix3.multiply(
      inverseTransform,
      AutoMovieEngineMatrix3.multiply(factors.rightColumns[8]!, a.transform),
    );
    const norm: number = Math.hypot(...raw);
    if (norm <= 0) throw new Error("camera-homography: nonrepresentable map");
    const matrix: number[] = raw.map((value: number): number => value / norm);
    const singular: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(
        [matrix.slice(0, 3), matrix.slice(3, 6), matrix.slice(6, 9)],
        options,
      );
    if (
      singular.singularValues[2]! / singular.singularValues[0]! <=
      singular.relativeNullCutoff
    )
      throw new Error("camera-homography: unresolved inverse");
    const inverse: number[] = new Array<number>(9).fill(0);
    for (let row: number = 0; row < 3; row++)
      for (let column: number = 0; column < 3; column++)
        for (let at: number = 0; at < 3; at++)
          inverse[row * 3 + column] +=
            (singular.rightColumns[at]![row]! *
              singular.leftColumns[at]![column]!) /
            singular.singularValues[at]!;
    return { matrix, inverse, designSingularRatio: ratio };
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
    if (first.length !== second.length)
      throw new Error("camera-error: paired points required");
    const transpose: number[] = AutoMovieEngineMatrix3.transpose(matrix);
    return first.map(
      (
        point: readonly [number, number],
        at: number,
      ): {
        signedSampsonPx: number;
        symmetricPointLinePx: number;
      } | null => {
        const other: readonly [number, number] = second[at]!;
        const line2: [number, number, number] = AutoMovieEngineMatrix3.apply(
          matrix,
          [point[0], point[1], 1],
        );
        const line1: [number, number, number] = AutoMovieEngineMatrix3.apply(
          transpose,
          [other[0], other[1], 1],
        );
        const incidence: number =
          other[0] * line2[0] + other[1] * line2[1] + line2[2];
        const norm1: number = Math.hypot(line1[0], line1[1]);
        const norm2: number = Math.hypot(line2[0], line2[1]);
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (norm1 <= 0 || norm2 <= 0 || Math.abs(incidence) === Infinity)
          return null;
        const signedSampsonPx: number = incidence / Math.hypot(norm1, norm2);
        const symmetricPointLinePx: number =
          (Math.abs(incidence) / norm1 + Math.abs(incidence) / norm2) / 2;
        return { signedSampsonPx, symmetricPointLinePx };
      },
    );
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
    if (first.length !== second.length)
      throw new Error("camera-homography: paired transfer points required");
    return first.map(
      (point: readonly [number, number], at: number): number | null => {
        const other: readonly [number, number] = second[at]!;
        let forward: [number, number, number];
        let backward: [number, number, number];
        // Finite coordinates can overflow the matrix action.
        try {
          forward = AutoMovieEngineMatrix3.apply(model.matrix, [...point, 1]);
          backward = AutoMovieEngineMatrix3.apply(model.inverse, [...other, 1]);
        } catch (error: unknown) {
          if (!AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(error)) throw error;
          return null;
        }
        if (forward[2] === 0 || backward[2] === 0) return null;
        const distance: number =
          Math.hypot(
            forward[0] / forward[2] - other[0],
            forward[1] / forward[2] - other[1],
            backward[0] / backward[2] - point[0],
            backward[1] / backward[2] - point[1],
          ) / Math.SQRT2;
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        return distance !== Infinity ? distance : null;
      },
    );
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
    if (thresholdPx <= 0)
      throw new Error("camera-score: positive pixel threshold required");
    const indices: number[] = [],
      values: number[] = [];
    for (let at: number = 0; at < residuals.length; at++) {
      const residual: number | null = residuals[at]!;
      if (residual !== null && Math.abs(residual) <= thresholdPx) {
        indices.push(at);
        values.push(Math.abs(residual));
      }
    }
    values.sort((a: number, b: number): number => a - b);
    if (values.length === 0) return { indices, medianPx: null, p90Px: null };
    const medianAt: number = (values.length - 1) / 2,
      p90At: number = 0.9 * (values.length - 1);
    const medianLower: number = Math.floor(medianAt),
      p90Lower: number = Math.floor(p90At);
    return {
      indices,
      medianPx:
        values[medianLower]! +
        (values[Math.ceil(medianAt)]! - values[medianLower]!) *
          (medianAt - medianLower),
      p90Px:
        values[p90Lower]! +
        (values[Math.ceil(p90At)]! - values[p90Lower]!) * (p90At - p90Lower),
    };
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
    if (
      population < 0 ||
      inliers < 0 ||
      inliers > population ||
      sampleSize < 1 ||
      confidence <= 0 ||
      confidence >= 1
    )
      throw new Error("camera-sampling: counts and confidence required");
    if (population < sampleSize || inliers < sampleSize) return Infinity;
    let success: number = 1;
    for (let at: number = 0; at < sampleSize; at++)
      success *= (inliers - at) / (population - at);
    if (success === 1) return 1;
    if (success <= 0) return Infinity;
    const required: number = Math.ceil(
      Math.log1p(-confidence) / Math.log1p(-success),
    );
    return required > 0 && required <= Number.MAX_SAFE_INTEGER
      ? required
      : Infinity;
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
    let score: IAutoMovieRecoveryCameraResidualsScore.IResult = initialScore;
    let fittedMatrix: number[] = matrix.slice();
    const initial: IAutoMovieRecoveryCameraPoseSelection.IResult =
      AutoMovieRecoveryCameraGeometry.selectCameraPose(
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
        AutoMovieRecoveryCameraGeometry.refineCameraPose(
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
        AutoMovieRecoveryCameraGeometry.measureEpipolarErrors(
          fittedMatrix,
          firstPoints,
          secondPoints,
        );
      const next: IAutoMovieRecoveryCameraResidualsScore.IResult =
        AutoMovieRecoveryCameraGeometry.scoreCameraResiduals(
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
    if (
      population < sampleSize ||
      sampleSize < 1 ||
      seed < 0 ||
      seed > 0xffffffff ||
      trial < 0
    )
      throw new Error(
        "camera-sampling: admitted finite sample identity required",
      );
    const indices: number[] = Array.from(
      { length: population },
      (_: unknown, at: number): number => at,
    );
    for (let at: number = 0; at < sampleSize; at++) {
      const selected: number =
        at +
        Math.floor(
          AutoMovieEngineMath.seededValue(seed, domain, trial, at) *
            (population - at),
        );
      const previous: number = indices[at]!;
      indices[at] = indices[selected]!;
      indices[selected] = previous;
    }
    return indices.slice(0, sampleSize);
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
    if (firstPoints.length === 0 || firstPoints.length !== secondPoints.length)
      throw new Error("camera-pose: nonempty paired pose evidence required");
    const calibrated: IAutoMovieRecoveryEpipolarMatrixCalibrate.IResult =
      AutoMovieRecoveryCameraGeometry.calibrateEpipolarMatrix(
        fundamental,
        first,
        second,
        maxSweeps,
      );
    const counts: number[] = [];

    interface IBest {
      pose: (typeof calibrated.poses)[number];
      points: IAutoMovieRecoveryCameraPointTriangulation.IResult[];
      positive: number;
      angles: number[];
    }
    let best: IBest | null = null;
    for (const pose of calibrated.poses) {
      const points: IAutoMovieRecoveryCameraPointTriangulation.IResult[] = [];
      const angles: number[] = [];
      for (let at: number = 0; at < firstPoints.length; at++) {
        const point: IAutoMovieRecoveryCameraPointTriangulation.IResult =
          AutoMovieRecoveryCameraGeometry.triangulateCameraPoint(
            firstPoints[at]!,
            secondPoints[at]!,
            first,
            second,
            pose,
            minimumDesignRatio,
            maxSweeps,
          );
        points.push(point);
        if (point?.positiveDepth) angles.push(point.parallaxRadians);
      }
      counts.push(angles.length);
      if (best === null || angles.length > best.positive)
        best = { pose, points, positive: angles.length, angles };
    }
    if (best === null)
      throw new Error("camera-pose: nonempty paired pose evidence required");
    best.angles.sort((a: number, b: number): number => a - b);
    const middle: number = (best.angles.length - 1) / 2;
    return {
      ...best.pose,
      fundamental: calibrated.fundamental,
      points: best.points,
      allPositiveDepthCounts: counts,
      positiveDepthFraction: best.positive / firstPoints.length,
      medianParallaxRadians:
        best.angles.length === 0
          ? null
          : (best.angles[Math.floor(middle)]! + best.angles[Math.ceil(middle)]!) /
            2,
      uniqueWinner:
        counts.filter((count: number): boolean => count === best!.positive)
          .length === 1,
      relativeProjectionDiscrepancy: calibrated.relativeProjectionDiscrepancy,
    };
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
    /*
     * Project a pixel fundamental matrix onto the supplied-calibration essential
     * manifold and return all four relative-pose candidates. Arrays are row-major;
     * each candidate maps first-camera coordinates to second-camera coordinates.
     * Translation has unit norm and carries no physical length measurement. The
     * equal-singular projection and four-pose ambiguity follow HZ chapter 9:
     * https://www.robots.ox.ac.uk/~vgg/hzbook/hzbook2/HZepipolar.pdf
     */
    const raw: number[] = AutoMovieEngineMatrix3.multiply(
      AutoMovieEngineMatrix3.transpose(second.matrix),
      AutoMovieEngineMatrix3.multiply(fundamental, first.matrix),
    );
    const factors: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(
        [raw.slice(0, 3), raw.slice(3, 6), raw.slice(6, 9)],
        { maxEntries: 9, maxSweeps, orthogonalityTolerance: 1e-12 },
      );
    const largest: number = factors.singularValues[0]!;
    const ratio: number = factors.singularValues[1]! / largest;
    if (largest === 0 || ratio <= factors.relativeNullCutoff)
      throw new Error("camera-essential: two resolved directions required");
    const frames: number[][] = [];
    for (const columns of [factors.leftColumns, factors.rightColumns]) {
      const a: number[] = columns[0]!;
      const b: number[] = columns[1]!;
      const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        { x: a[0]!, y: a[1]!, z: a[2]! },
        { x: b[0]!, y: b[1]!, z: b[2]! },
      );
      const length: number = Math.hypot(cross.x, cross.y, cross.z);
      if (length <= 0)
        throw new Error("camera-essential: unresolved orientation frame");
      frames.push([
        a[0]!,
        b[0]!,
        cross.x / length,
        a[1]!,
        b[1]!,
        cross.y / length,
        a[2]!,
        b[2]!,
        cross.z / length,
      ]);
    }
    const u: number[] = frames[0]!;
    const vt: number[] = AutoMovieEngineMatrix3.transpose(frames[1]!);
    const essential: number[] = AutoMovieEngineMatrix3.multiply(
      u,
      AutoMovieEngineMatrix3.multiply([1, 0, 0, 0, 1, 0, 0, 0, 0], vt),
    );
    const pixel: number[] = AutoMovieEngineMatrix3.multiply(
      AutoMovieEngineMatrix3.transpose(second.inverse),
      AutoMovieEngineMatrix3.multiply(essential, first.inverse),
    );
    const pixelNorm: number = Math.hypot(...pixel);
    if (pixelNorm <= 0)
      throw new Error(
        "camera-essential: nonrepresentable calibrated pixel matrix",
      );
    const meanRatio: number = (1 + ratio) / 2;
    const thirdRatio: number = factors.singularValues[2]! / largest;
    const relativeProjectionDiscrepancy: number =
      Math.hypot(1 - meanRatio, ratio - meanRatio, thirdRatio) /
      Math.hypot(1, ratio, thirdRatio);
    const poses: ICalibrateRecoveryEpipolarMatrixPose[] = [];
    const w: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 1];
    for (const quarterTurn of [w, AutoMovieEngineMatrix3.transpose(w)]) {
      const rotation: number[] = AutoMovieEngineMatrix3.multiply(
        u,
        AutoMovieEngineMatrix3.multiply(quarterTurn, vt),
      );
      for (const sign of [1, -1])
        poses.push({
          rotation: rotation.slice(),
          translation: [sign * u[2]!, sign * u[5]!, sign * u[8]!],
        });
    }
    return {
      essential,
      fundamental: pixel.map((value: number): number => value / pixelNorm),
      relativeProjectionDiscrepancy,
      poses,
    };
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
    if (firstPoints.length !== secondPoints.length || firstPoints.length < 8)
      throw new Error("camera-design: at least eight tentative pairs required");
    let matrix: number[] | null = null;
    let score: IAutoMovieRecoveryCameraResidualsScore.IResult = {
      indices: [],
      medianPx: null,
      p90Px: null,
    };
    let trials: number = 0,
      numericalRefusals: number = 0,
      localRefinements: number = 0;
    let localRefinementRefusals: number = 0,
      finalReestimations: number = 0;
    let required: number = Infinity;
    let finalRefinement: IAutoMovieRecoveryEpipolarModelRefinement.IResult | null =
      null;
    while (trials < budget.maxRansacTrials) {
      while (
        trials < budget.maxRansacTrials &&
        (trials < budget.minimumRansacTrials || trials < required)
      ) {
        checkpoint(trials, budget.maxRansacTrials);
        // ASCII FUND gives this model a reproducible domain distinct from HOMO.
        const sample: number[] = AutoMovieRecoveryCameraGeometry.sampleCameraIndices(
          firstPoints.length,
          8,
          policy.samplingSeed,
          0x46554e44,
          trials,
        );
        trials++;
        let candidate: number[];
        let candidateScore: typeof score;
        try {
          const original: IAutoMovieRecoveryEpipolarMatrixFitting.IResult =
            AutoMovieRecoveryCameraGeometry.fitEpipolarMatrix(
              sample.map(
                (at: number): readonly [number, number] => firstPoints[at]!,
              ),
              sample.map(
                (at: number): readonly [number, number] => secondPoints[at]!,
              ),
              policy.minimumDesignSingularRatio,
              budget.maxSingularSweeps,
            );
          candidate = AutoMovieRecoveryCameraGeometry.calibrateEpipolarMatrix(
            original.matrix,
            first,
            second,
            budget.maxSingularSweeps,
          ).fundamental;
          const errors: IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult =
            AutoMovieRecoveryCameraGeometry.measureEpipolarErrors(
              candidate,
              firstPoints,
              secondPoints,
            );
          candidateScore = AutoMovieRecoveryCameraGeometry.scoreCameraResiduals(
            errors.map(
              (error: (typeof errors)[number]): number | null =>
                error?.signedSampsonPx ?? null,
            ),
            policy.maximumSampsonErrorPx,
          );
        } catch (error: unknown) {
          if (!AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(error)) throw error;
          numericalRefusals++;
          continue;
        }
        if (
          candidateScore.indices.length >= 8 &&
          localRefinements < budget.maxLocalRefinements
        ) {
          localRefinements++;
          try {
            const refined: IAutoMovieRecoveryEpipolarModelRefinement.IResult =
              AutoMovieRecoveryCameraGeometry.refineEpipolarModel(
                candidate,
                candidateScore,
                firstPoints,
                secondPoints,
                first,
                second,
                policy,
                budget,
              );
            // Subset stability belongs to final qualification, not hypothesis
            // discovery. A spent continuous optimizer still cannot compete.
            const provisional: boolean =
              refined.converged ||
              (refined.refusal === "inlier-refit-budget" &&
                refined.fits.length > 0 &&
                refined.fits.every(
                  (fit: (typeof refined.fits)[number]): boolean => fit.converged,
                ));
            if (
              provisional &&
              (refined.score.indices.length > candidateScore.indices.length ||
                (refined.score.indices.length === candidateScore.indices.length &&
                  (refined.score.medianPx ?? Infinity) <
                    (candidateScore.medianPx ?? Infinity)))
            ) {
              candidate = refined.matrix;
              candidateScore = refined.score;
            }
            if (!refined.converged) localRefinementRefusals++;
          } catch (error: unknown) {
            if (!AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(error)) throw error;
            localRefinementRefusals++;
          }
        }
        if (
          candidateScore.indices.length < score.indices.length ||
          (candidateScore.indices.length === score.indices.length &&
            (candidateScore.medianPx ?? Infinity) >= (score.medianPx ?? Infinity))
        )
          continue;
        matrix = candidate;
        score = candidateScore;
        required = AutoMovieRecoveryCameraGeometry.requiredCameraTrials(
          firstPoints.length,
          score.indices.length,
          8,
          policy.samplingConfidence,
        );
      }
      if (matrix === null || score.indices.length < 8) break;
      checkpoint(trials, budget.maxRansacTrials);
      finalReestimations++;
      try {
        finalRefinement = AutoMovieRecoveryCameraGeometry.refineEpipolarModel(
          matrix,
          score,
          firstPoints,
          secondPoints,
          first,
          second,
          policy,
          budget,
        );
      } catch (error: unknown) {
        if (!AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(error)) throw error;
        localRefinementRefusals++;
        finalRefinement = null;
        break;
      }
      matrix = finalRefinement.matrix;
      score = finalRefinement.score;
      required = AutoMovieRecoveryCameraGeometry.requiredCameraTrials(
        firstPoints.length,
        score.indices.length,
        8,
        policy.samplingConfidence,
      );
      if (
        !finalRefinement.converged ||
        trials >= Math.max(budget.minimumRansacTrials, required)
      )
        break;
    }
    checkpoint(trials, budget.maxRansacTrials);
    return {
      matrix,
      score,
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
    if (first.length !== second.length || first.length < 4)
      throw new Error(
        "camera-homography: four or more final epipolar inliers required",
      );
    const forbiddenSupport: number = Math.ceil(
      policy.maximumHomographyOverlapFraction * first.length,
    );
    const required: number = AutoMovieRecoveryCameraGeometry.requiredCameraTrials(
      first.length,
      forbiddenSupport,
      4,
      policy.samplingConfidence,
    );
    let trials: number = 0,
      numericalRefusals: number = 0,
      refitRefusals: number = 0;
    let model: IAutoMovieRecoveryHomographyFitting.IResult | null = null;
    let score: IAutoMovieRecoveryCameraResidualsScore.IResult = {
      indices: [],
      medianPx: null,
      p90Px: null,
    };
    while (
      trials < budget.maxRansacTrials &&
      (trials < budget.minimumRansacTrials || trials < required) &&
      score.indices.length < forbiddenSupport
    ) {
      checkpoint(trials, budget.maxRansacTrials);
      // ASCII HOMO separates the planar stream from the epipolar proposal domain.
      const sample: number[] = AutoMovieRecoveryCameraGeometry.sampleCameraIndices(
        first.length,
        4,
        policy.samplingSeed,
        0x484f4d4f,
        trials,
      );
      trials++;
      let candidate: IAutoMovieRecoveryHomographyFitting.IResult;
      let candidateScore: IAutoMovieRecoveryCameraResidualsScore.IResult;
      try {
        candidate = AutoMovieRecoveryCameraGeometry.fitHomography(
          sample.map((at: number): readonly [number, number] => first[at]!),
          sample.map((at: number): readonly [number, number] => second[at]!),
          policy.minimumDesignSingularRatio,
          budget.maxSingularSweeps,
        );
        candidateScore = AutoMovieRecoveryCameraGeometry.scoreCameraResiduals(
          AutoMovieRecoveryCameraGeometry.measureHomographyErrors(candidate, first, second),
          policy.maximumHomographyTransferPx,
        );
      } catch (error: unknown) {
        if (!AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(error)) throw error;
        numericalRefusals++;
        continue;
      }
      if (
        candidateScore.indices.length < score.indices.length ||
        (candidateScore.indices.length === score.indices.length &&
          (candidateScore.medianPx ?? Infinity) >= (score.medianPx ?? Infinity))
      )
        continue;
      for (
        let refit: number = 0;
        refit < 3 && candidateScore.indices.length >= 4;
        refit++
      ) {
        try {
          const refined: typeof candidate = AutoMovieRecoveryCameraGeometry.fitHomography(
            candidateScore.indices.map(
              (at: number): readonly [number, number] => first[at]!,
            ),
            candidateScore.indices.map(
              (at: number): readonly [number, number] => second[at]!,
            ),
            policy.minimumDesignSingularRatio,
            budget.maxSingularSweeps,
          );
          const next: typeof candidateScore = AutoMovieRecoveryCameraGeometry.scoreCameraResiduals(
            AutoMovieRecoveryCameraGeometry.measureHomographyErrors(
              refined,
              first,
              second,
            ),
            policy.maximumHomographyTransferPx,
          );
          const unchanged: boolean =
            next.indices.length === candidateScore.indices.length &&
            next.indices.every(
              (value: number, at: number): boolean =>
                value === candidateScore.indices[at],
            );
          if (
            next.indices.length < candidateScore.indices.length ||
            (next.indices.length === candidateScore.indices.length &&
              (next.medianPx ?? Infinity) >=
                (candidateScore.medianPx ?? Infinity))
          )
            break;
          candidate = refined;
          candidateScore = next;
          if (unchanged) break;
        } catch (error: unknown) {
          if (!AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(error)) throw error;
          refitRefusals++;
          break;
        }
      }
      model = candidate;
      score = candidateScore;
    }
    checkpoint(trials, budget.maxRansacTrials);
    return {
      model,
      score,
      population: first.length,
      forbiddenSupport,
      trials,
      requiredTrialsAtForbiddenSupport: required !== Infinity ? required : null,
      conditionalTrialTargetMet:
        trials >= required && trials >= budget.minimumRansacTrials,
      forbiddenOverlapFound: score.indices.length >= forbiddenSupport,
      numericalRefusals,
      refitRefusals,
    };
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
    onProposal: (() => void) | undefined = (): void => {},
    onTrace?: ((event: IAutoMovieRecoveryResectionTrace) => void) | undefined,
  ): IAutoMovieRecoveryResectionConsensus {
    if (points.length !== pixels.length)
      throw new Error("camera-map: paired resection population required");
    const emit: ((event: IAutoMovieRecoveryResectionTrace) => void) | undefined =
      onTrace
        ? (event: IAutoMovieRecoveryResectionTrace): void =>
            onTrace(structuredClone(event))
        : undefined;
    function score(
      pose: IAutoMovieRecoveryMapPose,
    ): IAutoMovieRecoveryResectionScore {
      const indices: number[] = [];
      let cost: number = 0;
      for (let at: number = 0; at < points.length; at++) {
        const projection: IAutoMovieRecoveryMapProjection | null =
          AutoMovieRecoveryCameraMap.projectMapPoint(
            pose,
            points[at]!,
            intrinsic,
          );
        const error: number =
          projection === null
            ? Infinity
            : Math.hypot(
                projection.pixel[0] - pixels[at]![0],
                projection.pixel[1] - pixels[at]![1],
              );
        if (error <= policy.maximumReprojectionErrorPx) indices.push(at);
        cost += Math.min(error, policy.maximumReprojectionErrorPx) ** 2;
      }
      return { indices, cost };
    }
    function numerical(error: unknown): boolean {
      return (
        error instanceof Error &&
        error.name === "Error" &&
        /^(camera-(resection|map):|singular-matrix:|matrix3:)/.test(error.message)
      );
    }
    let pose: IAutoMovieRecoveryMapPose | null = null;
    let best: IAutoMovieRecoveryResectionScore = {
      indices: [],
      cost: Infinity,
    };
    let trials: number = 0,
      localRefinements: number = 0,
      numericalRefusals: number = 0,
      finalRefits: number = 0,
      required: number = Infinity;
    let stable: boolean = false;
    let refinement: IAutoMovieRecoveryResectionRefinement.IResult | null = null;
    while (
      points.length >= 6 &&
      trials < budget.maxResectionTrials &&
      (trials < budget.minimumResectionTrials || trials < required)
    ) {
      checkpoint();
      onProposal();
      const sample: number[] = AutoMovieRecoveryCameraGeometry.sampleCameraIndices(
        points.length,
        6,
        policy.samplingSeed,
        0x504e5052,
        trials++,
      );
      const diagnostic: IAutoMovieRecoveryResectionDesignTrace | undefined =
        onTrace ? { stage: "admission" } : undefined;
      let designError: string | null = null;
      let candidate: IAutoMovieRecoveryMapPose | null = null;
      try {
        candidate = AutoMovieRecoveryCameraGeometry.fitResectionDesign(
          sample.map(
            (at: number): readonly [number, number, number] => points[at]!,
          ),
          sample.map((at: number): readonly [number, number] => pixels[at]!),
          inverse,
          policy,
          budget,
          diagnostic,
        ).pose;
      } catch (error: unknown) {
        if (!numerical(error)) throw error;
        numericalRefusals++;
        designError = error instanceof Error ? error.message : String(error);
      }
      if (candidate === null) {
        emit?.({
          phase: "proposal",
          index: trials - 1,
          sample,
          design: diagnostic!,
          error: designError,
          beforePose: null,
          before: null,
          refinementAttempted: false,
          refinement: null,
          afterPose: null,
          after: null,
          stable: null,
        });
        continue;
      }
      let measured: IAutoMovieRecoveryResectionScore = score(candidate);
      const beforePose: IAutoMovieRecoveryMapPose = candidate;
      const before: IAutoMovieRecoveryResectionScore = measured;
      let local: IAutoMovieRecoveryResectionRefinement.IResult | null = null;
      let localError: string | null = null;
      let refinementAttempted: boolean = false;
      if (
        measured.indices.length >= 6 &&
        localRefinements < budget.maxLocalRefinements
      ) {
        localRefinements++;
        refinementAttempted = true;
        // Checkpoints stay outside speculative numerical catches.
        try {
          local = AutoMovieRecoveryCameraGeometry.refineResection(
            candidate,
            measured.indices.map(
              (at: number): readonly [number, number, number] => points[at]!,
            ),
            measured.indices.map(
              (at: number): readonly [number, number] => pixels[at]!,
            ),
            intrinsic,
            policy,
            budget,
            (): void => {},
          );
        } catch (error: unknown) {
          if (!numerical(error)) throw error;
          numericalRefusals++;
          localError = error instanceof Error ? error.message : String(error);
        }
        checkpoint();
        if (local?.converged) {
          const fitted: IAutoMovieRecoveryResectionScore = score(local.pose);
          if (
            fitted.indices.length > measured.indices.length ||
            (fitted.indices.length === measured.indices.length &&
              fitted.cost < measured.cost)
          ) {
            candidate = local.pose;
            measured = fitted;
          }
        }
      }
      emit?.({
        phase: "proposal",
        index: trials - 1,
        sample,
        design: diagnostic!,
        error: localError,
        beforePose,
        before,
        refinementAttempted,
        refinement: local,
        afterPose: candidate,
        after: measured,
        stable: null,
      });
      if (
        measured.indices.length > best.indices.length ||
        (measured.indices.length === best.indices.length &&
          measured.cost < best.cost)
      ) {
        pose = candidate;
        best = measured;
        required = AutoMovieRecoveryCameraGeometry.requiredCameraTrials(
          points.length,
          best.indices.length,
          6,
          policy.samplingConfidence,
        );
      }
    }
    while (pose !== null && best.indices.length >= 6 && finalRefits < 3) {
      checkpoint();
      finalRefits++;
      const beforePose: IAutoMovieRecoveryMapPose = pose;
      const before: IAutoMovieRecoveryResectionScore = best;
      let finalError: string | null = null;
      let finalFit: IAutoMovieRecoveryResectionRefinement.IResult | null = null;
      try {
        finalFit = AutoMovieRecoveryCameraGeometry.refineResection(
          pose,
          best.indices.map(
            (at: number): readonly [number, number, number] => points[at]!,
          ),
          best.indices.map(
            (at: number): readonly [number, number] => pixels[at]!,
          ),
          intrinsic,
          policy,
          budget,
          (): void => {},
        );
      } catch (error: unknown) {
        if (!numerical(error)) throw error;
        numericalRefusals++;
        finalError = error instanceof Error ? error.message : String(error);
      }
      if (finalError !== null) {
        emit?.({
          phase: "final-refit",
          index: finalRefits - 1,
          sample: before.indices,
          design: null,
          error: finalError,
          beforePose,
          before,
          refinementAttempted: true,
          refinement: null,
          afterPose: null,
          after: null,
          stable: null,
        });
        break;
      }
      refinement = finalFit!;
      checkpoint();
      if (!refinement.converged) {
        emit?.({
          phase: "final-refit",
          index: finalRefits - 1,
          sample: before.indices,
          design: null,
          error: null,
          beforePose,
          before,
          refinementAttempted: true,
          refinement,
          afterPose: null,
          after: null,
          stable: null,
        });
        break;
      }
      const next: IAutoMovieRecoveryResectionScore = score(refinement.pose);
      stable =
        next.indices.length === best.indices.length &&
        next.indices.every(
          (at: number, offset: number): boolean => at === best.indices[offset],
        );
      pose = refinement.pose;
      best = next;
      emit?.({
        phase: "final-refit",
        index: finalRefits - 1,
        sample: before.indices,
        design: null,
        error: null,
        beforePose,
        before,
        refinementAttempted: true,
        refinement,
        afterPose: pose,
        after: best,
        stable,
      });
      if (stable) break;
    }
    required = AutoMovieRecoveryCameraGeometry.requiredCameraTrials(
      points.length,
      best.indices.length,
      6,
      policy.samplingConfidence,
    );
    const refusalReasons: string[] = [];
    if (
      best.indices.length < policy.minimumResectionInliers ||
      best.indices.length / points.length < policy.minimumResectionInlierFraction
    )
      refusalReasons.push("insufficient-resection-support");
    if (pose === null) refusalReasons.push("no-resection-initializer");
    if (!stable) refusalReasons.push("unstable-resection-support");
    if (!refinement?.converged) refusalReasons.push("resection-not-converged");
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      required === Infinity ||
      trials < Math.max(required, budget.minimumResectionTrials)
    )
      refusalReasons.push("resection-trial-target-not-met");
    return {
      pose: refusalReasons.length === 0 ? pose : null,
      indices: best.indices,
      trials,
      requiredTrials: required !== Infinity ? required : null,
      localRefinements,
      numericalRefusals,
      finalRefits,
      stable,
      refusalReasons,
      refinement,
    };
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
    /*
     * Initialize a calibrated nonplanar resection from at least six 3D/pixel pairs.
     * Isotropic centroid/RMS normalization in both charts conditions the original
     * 2N-by-12 DLT. The proper rotation is projected from its calibrated block,
     * then that same rotation reverses world centering in the translation. This
     * preserves origin/unit covariance even when the noisy block is not rigid. This
     * nonminimal initializer does not support planar or rank-unresolved designs.
     * The DLT/nonplanar distinction is described by OpenCV's official solvePnP
     * guide: https://docs.opencv.org/4.x/d5/d1f/calib3d_solvePnP.html An optional
     * fresh caller-owned trace receives computed stage evidence only; diagnostic
     * projective or pre-gate rigid coefficients never imply acceptance.
     */
    if (trace) trace.stage = "admission";
    if (
      points.length < 6 ||
      points.length !== pixels.length ||
      24 * points.length > budget.maxLinearEntries ||
      budget.maxLinearEntries < 144
    )
      throw new Error(
        "camera-resection: paired nonplanar points and admitted linear entries required",
      );
    const options: IAutoMovieSingularMatrixBudget = {
      maxEntries: budget.maxLinearEntries,
      maxSweeps: budget.maxSingularSweeps,
      orthogonalityTolerance: 1e-12,
    };
    if (trace) trace.stage = "normalization";
    const centroid: number[] = [0, 0, 0];
    const rays: [number, number][] = pixels.map(
      (pixel: readonly [number, number]): [number, number] => {
        const ray: [number, number, number] = AutoMovieEngineMatrix3.apply(
          inverse,
          [...pixel, 1],
        );
        return [ray[0] / ray[2], ray[1] / ray[2]];
      },
    );
    for (const point of points)
      for (let at: number = 0; at < 3; at++)
        centroid[at] += point[at]! / points.length;
    const centre2: number[] = [0, 0];
    for (const ray of rays)
      for (let at: number = 0; at < 2; at++)
        centre2[at] += ray[at]! / rays.length;
    const centred: number[][] = points.map(
      (point: readonly [number, number, number]): number[] =>
        point.map((value: number, at: number): number => value - centroid[at]!),
    );
    const radius3: number = Math.sqrt(
      centred.reduce(
        (sum: number, point: number[]): number =>
          sum +
          point.reduce(
            (q: number, value: number): number => q + value * value,
            0,
          ),
        0,
      ) / points.length,
    );
    const radius2: number = Math.sqrt(
      rays.reduce(
        (sum: number, point: [number, number]): number =>
          sum + (point[0] - centre2[0]!) ** 2 + (point[1] - centre2[1]!) ** 2,
        0,
      ) / points.length,
    );
    if (radius3 <= 0 || radius2 <= 0)
      throw new Error("camera-resection: unresolved normalization");
    const scale3: number = Math.sqrt(3) / radius3,
      scale2: number = Math.SQRT2 / radius2;
    const normalized: number[][] = centred.map((point: number[]): number[] =>
      point.map((value: number): number => value * scale3),
    );
    if (trace) trace.stage = "span-factorization";
    const span: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(normalized, options);
    if (trace) {
      trace.stage = "span";
      trace.spanRatio = span.singularValues[2]! / span.singularValues[0]!;
    }
    if (
      span.singularValues[2]! / span.singularValues[0]! <
      policy.minimumDesignSingularRatio
    )
      throw new Error(
        "camera-resection: nonplanar three-dimensional span required",
      );
    const rows: number[][] = [];
    for (let at: number = 0; at < points.length; at++) {
      const x: number[] = [...normalized[at]!, 1];
      const u: number = (rays[at]![0] - centre2[0]!) * scale2,
        v: number = (rays[at]![1] - centre2[1]!) * scale2;
      rows.push([
        ...x,
        0,
        0,
        0,
        0,
        ...x.map((value: number): number => -u * value),
      ]);
      rows.push([
        0,
        0,
        0,
        0,
        ...x,
        ...x.map((value: number): number => -v * value),
      ]);
    }
    if (trace) trace.stage = "design-factorization";
    const factors: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(rows, options);
    const designRatio: number =
        factors.singularValues[10]! / factors.singularValues[0]!,
      nullRatio: number =
        factors.singularValues[11]! / factors.singularValues[10]!;
    if (trace) {
      trace.stage = "design-rank";
      trace.designRatio = designRatio;
      trace.nullRatio = nullRatio;
    }
    if (
      designRatio < policy.minimumDesignSingularRatio ||
      nullRatio > policy.maximumDltNullRatio
    )
      throw new Error("camera-resection: unresolved projective design");
    const p: number[] = factors.rightColumns[11]!.slice();
    // P = T2^-1 * Pnormalized * T3. T3 is isotropic, retaining a rigid metric chart.
    const unimage: number[][] = [
      [1 / scale2, 0, centre2[0]!],
      [0, 1 / scale2, centre2[1]!],
      [0, 0, 1],
    ];
    const denormalized: number[] = [];
    const centeredTranslation: number[] = [];
    for (let row: number = 0; row < 3; row++) {
      const value: number[] = [0, 0, 0, 0];
      for (let column: number = 0; column < 4; column++)
        for (let inner: number = 0; inner < 3; inner++)
          value[column] += unimage[row]![inner]! * p[4 * inner + column]!;
      centeredTranslation.push(value[3]!);
      denormalized.push(
        value[0]! * scale3,
        value[1]! * scale3,
        value[2]! * scale3,
        value[3]! -
          scale3 *
            value
              .slice(0, 3)
              .reduce(
                (sum: number, term: number, at: number): number =>
                  sum + term * centroid[at]!,
                0,
              ),
      );
    }
    if (trace) {
      trace.stage = "rotation-block";
      trace.projective = denormalized.slice();
    }
    let block: number[] = [0, 1, 2, 4, 5, 6, 8, 9, 10].map(
      (at: number): number => denormalized[at]!,
    );
    const determinant: number =
      block[0]! * (block[4]! * block[8]! - block[5]! * block[7]!) -
      block[1]! * (block[3]! * block[8]! - block[5]! * block[6]!) +
      block[2]! * (block[3]! * block[7]! - block[4]! * block[6]!);
    if (determinant === 0)
      throw new Error("camera-resection: unresolved rotation block");
    const sign: number = determinant < 0 ? -1 : 1;
    block = block.map((value: number): number => sign * value);
    if (trace) {
      trace.stage = "rotation-factorization";
      trace.projectiveSign = sign;
    }
    const rotationFactors: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(
        [block.slice(0, 3), block.slice(3, 6), block.slice(6, 9)],
        options,
      );
    if (trace) trace.stage = "rotation-rank";
    if (rotationFactors.numericalRank !== 3)
      throw new Error("camera-resection: unresolved rotation projection");
    const rotation: number[] = new Array<number>(9).fill(0);
    for (let row: number = 0; row < 3; row++)
      for (let column: number = 0; column < 3; column++)
        for (let inner: number = 0; inner < 3; inner++)
          rotation[3 * row + column] +=
            rotationFactors.leftColumns[inner]![row]! *
            rotationFactors.rightColumns[inner]![column]!;
    const scale: number = rotationFactors.singularValues.reduce(
      (sum: number, value: number): number => sum + value / 3,
      0,
    );
    const projectionError: number =
      Math.hypot(
        ...block.map(
          (value: number, at: number): number => value - scale * rotation[at]!,
        ),
      ) / Math.hypot(...block);
    // In the centered chart, C/s is the camera coordinate of the world centroid.
    // After projecting A to sR, undo centering with R: t=C/s-R*c. Using the raw
    // projective A here would shift t by -(A/s)*offset rather than -R*offset when
    // the same noisy observations are expressed in another world-origin chart.
    function translationRow(row: 0 | 1 | 2): number {
      return (
        (sign * centeredTranslation[row]!) / scale -
        rotation
          .slice(3 * row, 3 * row + 3)
          .reduce(
            (sum: number, entry: number, column: number): number =>
              sum + entry * centroid[column]!,
            0,
          )
      );
    }
    const translation: [number, number, number] = [
      translationRow(0),
      translationRow(1),
      translationRow(2),
    ];
    if (trace) {
      trace.stage = "projection";
      trace.projectionError = projectionError;
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (
        ![...rotation, ...translation].some(
          (value: number): boolean => Math.abs(value) === Infinity,
        )
      )
        trace.projectedPose = {
          rotation: rotation.slice(),
          translation: [...translation],
        };
    }
    if (scale <= 0 || projectionError > policy.maximumRotationProjectionError)
      throw new Error("camera-resection: nonrigid projective rotation block");
    if (trace) trace.stage = "pose";
    if (trace) trace.stage = "complete";
    return {
      pose: { rotation, translation },
      designRatio,
      nullRatio,
      projectionError,
    };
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
    if (
      points.length < 6 ||
      points.length !== pixels.length ||
      (2 * points.length + 6) * 6 > budget.maxLinearEntries
    )
      throw new Error(
        "camera-resection: bounded fixed observation population required",
      );
    function evaluate(
      pose: IAutoMovieRecoveryMapPose,
    ): IRefineRecoveryResectionEvaluateResult | null {
      const rows: number[][] = [],
        right: number[] = [];
      let cost: number = 0;
      for (let at: number = 0; at < points.length; at++) {
        const value: IAutoMovieRecoveryMapProjection | null =
          AutoMovieRecoveryCameraMap.projectMapPoint(
            pose,
            points[at]!,
            intrinsic,
          );
        if (value === null) return null;
        const residual: number[] = [
          value.pixel[0] - pixels[at]![0],
          value.pixel[1] - pixels[at]![1],
        ];
        const norm: number = Math.hypot(...residual),
          hypotenuse: number = Math.hypot(1, norm / policy.lossScalePx),
          weight: number = 1 / Math.sqrt(hypotenuse);
        cost += norm * (norm / (hypotenuse + 1));
        for (let axis: number = 0; axis < 2; axis++) {
          rows.push(
            value.cameraJacobian[axis]!.map(
              (entry: number): number => entry * weight,
            ),
          );
          right.push(-residual[axis]! * weight);
        }
      }
      return { cost, rows, right };
    }
    let pose: IAutoMovieRecoveryMapPose = {
      rotation: initial.rotation.slice(),
      translation: [...initial.translation],
    };
    let current: IRefineRecoveryResectionEvaluateResult | null = evaluate(pose);
    if (current === null)
      throw new Error("camera-resection: initial nonpositive landmark depth");
    const initialCost: number = current.cost;
    let damping: number = 1e-3,
      iterations: number = 0,
      acceptedSteps: number = 0,
      minimumDesignRatio: number = Infinity;
    let termination: "gradient" | "step" | "cost" | "iteration-budget" =
      "iteration-budget";
    for (; iterations < budget.maxRefinementIterations; iterations++) {
      checkpoint();
      const solved: IAutoMovieRecoveryMapDesignFit = AutoMovieRecoveryCameraMap.solveMapDesign(
        current.rows,
        current.right,
        policy.minimumDesignSingularRatio,
        damping,
        budget,
      );
      minimumDesignRatio = Math.min(minimumDesignRatio, solved.designRatio);
      if (solved.gradient <= 1e-8) {
        termination = "gradient";
        break;
      }
      const trial: IAutoMovieRecoveryMapPose = AutoMovieRecoveryCameraMap.stepMapPose(
        pose,
        solved.step,
      );
      const measured: IRefineRecoveryResectionEvaluateResult | null =
        evaluate(trial);
      if (measured !== null && measured.cost < current.cost) {
        const decrease: number = current.cost - measured.cost;
        pose = trial;
        current = measured;
        acceptedSteps++;
        damping /= 3;
        if (Math.hypot(...solved.step) <= 1e-8) {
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
      if (damping <= 0)
        throw new Error("camera-resection: exhausted representable damping");
    }
    return {
      pose,
      converged: termination !== "iteration-budget",
      iterations,
      acceptedSteps,
      initialCost,
      finalCost: current.cost,
      minimumDesignRatio,
      termination,
    };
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
    if (
      firstPoints.length !== secondPoints.length ||
      firstPoints.length < 8 ||
      policy.lossScalePx <= 0
    )
      throw new Error(
        "camera-refinement: fixed paired subset and positive loss scale required",
      );
    let pose: IRefineRecoveryCameraPose = {
      rotation: initial.rotation.slice(),
      translation: [...initial.translation],
    };
    function costOf(residuals: readonly number[]): number {
      let sum: number = 0;
      for (const residual of residuals) {
        const absolute: number = Math.abs(residual);
        // Rationalizing sqrt(1+z^2)-1 preserves the small-residual loss.
        sum +=
          absolute *
          (absolute / (Math.hypot(1, residual / policy.lossScalePx) + 1));
      }
      return sum;
    }
    let model: IAutoMovieRecoveryPoseModelCreation.IResult =
      AutoMovieRecoveryCameraMap.createPoseModel(pose, first, second);
    let linear: IAutoMovieRecoveryPoseResidualsLinearize.IResult =
      AutoMovieRecoveryCameraMap.linearizePoseResiduals(
        model,
        firstPoints,
        secondPoints,
      );
    let cost: number = costOf(linear.residuals);
    const initialCost: number = cost;
    let damping: number = 1e-3;
    let iterations: number = 0,
      acceptedSteps: number = 0,
      minimumLocalDesignRatio: number = Infinity;
    let termination: IAutoMovieRecoveryCameraPoseRefinement.IResult["termination"] =
      "iteration-budget";
    let prepared: IRefineRecoveryCameraPosePrepared | null = null;
    const options: IAutoMovieSingularMatrixBudget = {
      maxEntries: Math.max(25, 5 * (firstPoints.length + 5)),
      maxSweeps: policy.maxSweeps,
      orthogonalityTolerance: 1e-12,
    };
    for (; iterations < policy.maxIterations; iterations++) {
      if (prepared === null) {
        const weighted: number[][] = [],
          right: number[] = [],
          scales: number[] = new Array<number>(5).fill(0);
        for (let at: number = 0; at < linear.residuals.length; at++) {
          const weight: number =
            1 /
            Math.sqrt(Math.hypot(1, linear.residuals[at]! / policy.lossScalePx));
          const row: number[] = linear.jacobian[at]!.map(
            (value: number): number => value * weight,
          );
          weighted.push(row);
          right.push(-linear.residuals[at]! * weight);
          for (let column: number = 0; column < 5; column++)
            scales[column] = Math.hypot(scales[column]!, row[column]!);
        }
        if (scales.some((scale: number): boolean => scale <= 0))
          throw new Error(
            "camera-refinement: unresolved local parameter direction",
          );
        const rows: number[][] = weighted.map((row: number[]): number[] =>
          row.map(
            (value: number, column: number): number => value / scales[column]!,
          ),
        );
        const rank: IAutoMovieSingularDecomposition =
          AutoMovieEngineMath.decomposeSingularMatrix(rows, options);
        const ratio: number = rank.singularValues[4]! / rank.singularValues[0]!;
        if (rank.singularValues[0] === 0 || ratio < policy.minimumDesignRatio)
          throw new Error("camera-refinement: rank-degenerate local pose design");
        minimumLocalDesignRatio = Math.min(minimumLocalDesignRatio, ratio);
        let gradient: number = 0;
        for (let column: number = 0; column < 5; column++) {
          let component: number = 0;
          for (let at: number = 0; at < rows.length; at++)
            component += rows[at]![column]! * right[at]!;
          gradient = Math.max(gradient, Math.abs(component));
        }
        prepared = { rows, right, scales, gradient };
      }
      if (prepared.gradient <= 1e-8) {
        termination = "gradient";
        break;
      }
      const rootDamping: number = Math.sqrt(damping);
      const augmented: number[][] = prepared.rows.slice();
      for (let row: number = 0; row < 5; row++)
        augmented.push(
          Array.from({ length: 5 }, (_: unknown, column: number): number =>
            row === column ? rootDamping : 0,
          ),
        );
      const factors: IAutoMovieSingularDecomposition =
        AutoMovieEngineMath.decomposeSingularMatrix(augmented, options);
      const scaledStep: number[] = new Array<number>(5).fill(0);
      for (let component: number = 0; component < 5; component++) {
        let projection: number = 0;
        for (let row: number = 0; row < prepared.right.length; row++)
          projection +=
            factors.leftColumns[component]![row]! * prepared.right[row]!;
        const coefficient: number =
          projection / factors.singularValues[component]!;
        for (let column: number = 0; column < 5; column++)
          scaledStep[column] +=
            factors.rightColumns[component]![column]! * coefficient;
      }
      const step: number[] = scaledStep.map(
        (value: number, at: number): number => value / prepared!.scales[at]!,
      );
      const candidate: typeof pose = AutoMovieRecoveryCameraMap.stepRelativePose(
        pose,
        model.tangent,
        step,
      );
      const candidateModel: IAutoMovieRecoveryPoseModelCreation.IResult =
        AutoMovieRecoveryCameraMap.createPoseModel(candidate, first, second);
      const errors: IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult =
        AutoMovieRecoveryCameraGeometry.measureEpipolarErrors(
          candidateModel.matrix,
          firstPoints,
          secondPoints,
        );
      if (
        errors.some((error: (typeof errors)[number]): boolean => error === null)
      )
        throw new Error("camera-refinement: undefined trial pixel objective");
      const nextCost: number = costOf(
        errors.map(
          (error: (typeof errors)[number]): number => error!.signedSampsonPx,
        ),
      );
      if (nextCost < cost) {
        const decrease: number = cost - nextCost;
        pose = candidate;
        model = candidateModel;
        cost = nextCost;
        acceptedSteps++;
        damping /= 3;
        if (damping <= 0)
          throw new Error(
            "camera-refinement: damping is no longer representable",
          );
        if (Math.hypot(...step) <= 1e-8) {
          termination = "step";
          iterations++;
          break;
        }
        if (decrease <= 1e-8 * Math.max(1, cost)) {
          termination = "cost";
          iterations++;
          break;
        }
        linear = AutoMovieRecoveryCameraMap.linearizePoseResiduals(model, firstPoints, secondPoints);
        prepared = null;
      } else {
        damping *= 10;
      }
    }
    return {
      ...pose,
      fundamental: model.matrix,
      converged: termination !== "iteration-budget",
      termination,
      iterations,
      acceptedSteps,
      initialCost,
      finalCost: cost,
      minimumLocalDesignRatio,
    };
  }

  /**
   * Centre a nonempty pixel-point population and scale its mean Euclidean
   * distance to sqrt(2). Return normalized coordinates and a row-major
   * similarity transform. Coincident or unrepresentable charts throw.
   */
  export function normalizeImagePoints(
    points: readonly (readonly [number, number])[],
  ): IAutoMovieRecoveryImagePointsNormalization.IResult {
    /*
     * Centre matched image points and set their mean Euclidean distance to sqrt(2).
     * Hartley's normalized eight-point construction acts on the original design:
     * https://users.cecs.anu.edu.au/~hartley/Papers/fundamental/fundamental.pdf
     * Coincident or nonrepresentable charts refuse instead of adding an arbitrary
     * spread. This normalization changes a fitting chart, never source pixels.
     */
    if (points.length === 0)
      throw new Error("camera-design: empty point population");
    let cx: number = 0,
      cy: number = 0;
    for (const point of points) {
      cx += point[0];
      cy += point[1];
    }
    cx /= points.length;
    cy /= points.length;
    let distance: number = 0;
    for (const point of points)
      distance += Math.hypot(point[0] - cx, point[1] - cy);
    distance /= points.length;
    const scale: number = Math.SQRT2 / distance;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      distance <= 0 ||
      distance === Infinity ||
      scale <= 0 ||
      scale === Infinity
    )
      throw new Error(
        "camera-design: coincident or unrepresentable normalization",
      );
    const normalized: [number, number][] = points.map(
      (point: readonly [number, number]): [number, number] => [
        (point[0] - cx) * scale,
        (point[1] - cy) * scale,
      ],
    );
    const transform: number[] = [
      scale,
      0,
      -scale * cx,
      0,
      scale,
      -scale * cy,
      0,
      0,
      1,
    ];
    return { points: normalized, transform };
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
    const ray1: [number, number, number] = AutoMovieEngineMatrix3.apply(
      first.inverse,
      [...firstPoint, 1],
    );
    const ray2: [number, number, number] = AutoMovieEngineMatrix3.apply(
      second.inverse,
      [...secondPoint, 1],
    );
    const r: readonly number[] = pose.rotation;
    const t: readonly number[] = pose.translation;

    // Parallel rays do not determine depth. Read the angle before the DLT, whose
    // rounded null vector can give a point at infinity a tiny nonzero weight.
    const parallaxRadians: number | null = measureParallax(ray1, ray2, r);
    if (parallaxRadians === null) return null;

    const rows: number[][] = [
      [-1, 0, ray1[0], 0],
      [0, -1, ray1[1], 0],
      [
        ray2[0] * r[6]! - r[0]!,
        ray2[0] * r[7]! - r[1]!,
        ray2[0] * r[8]! - r[2]!,
        ray2[0] * t[2]! - t[0]!,
      ],
      [
        ray2[1] * r[6]! - r[3]!,
        ray2[1] * r[7]! - r[4]!,
        ray2[1] * r[8]! - r[5]!,
        ray2[1] * t[2]! - t[1]!,
      ],
    ];
    const factors: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(rows, {
        maxEntries: 16,
        maxSweeps,
        orthogonalityTolerance: 1e-12,
      });
    const ratio: number = factors.singularValues[2]! / factors.singularValues[0]!;
    if (factors.singularValues[0] === 0 || ratio < minimumDesignRatio)
      return null;
    const homogeneous: number[] = factors.rightColumns[3]!;
    if (homogeneous[3] === 0) return null;
    const point: [number, number, number] = [
      homogeneous[0]! / homogeneous[3]!,
      homogeneous[1]! / homogeneous[3]!,
      homogeneous[2]! / homogeneous[3]!,
    ];
    // A near-zero homogeneous weight overflows the point it divides. Test it
    // before the rotation, whose Engine action refuses an infinite product.
    if (point.some(isInfinite) || point[2] === 0) return null;
    const rotated: [number, number, number] = AutoMovieEngineMatrix3.apply(
      r,
      point,
    );
    const inSecond: [number, number, number] = [
      rotated[0] + t[0]!,
      rotated[1] + t[1]!,
      rotated[2] + t[2]!,
    ];
    if (inSecond.some(isInfinite) || inSecond[2] === 0) return null;
    const projection1: [number, number, number] | null = projectCalibratedPoint(
      first.matrix,
      [point[0] / point[2], point[1] / point[2], 1],
    );
    const projection2: [number, number, number] | null = projectCalibratedPoint(
      second.matrix,
      [inSecond[0] / inSecond[2], inSecond[1] / inSecond[2], 1],
    );
    if (projection1 === null || projection2 === null) return null;
    const firstReprojectionPx: number = Math.hypot(
      projection1[0] - firstPoint[0],
      projection1[1] - firstPoint[1],
    );
    const secondReprojectionPx: number = Math.hypot(
      projection2[0] - secondPoint[0],
      projection2[1] - secondPoint[1],
    );
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (firstReprojectionPx === Infinity || secondReprojectionPx === Infinity)
      return null;
    return {
      point,
      firstDepth: point[2],
      secondDepth: inSecond[2],
      positiveDepth: point[2] > 0 && inSecond[2] > 0,
      parallaxRadians,
      firstReprojectionPx,
      secondReprojectionPx,
    };
  }
}

interface IRefineRecoveryEpipolarModelPose {
  rotation: number[];
  translation: [number, number, number];
}

interface ICalibrateRecoveryEpipolarMatrixPose {
  rotation: number[];
  translation: [number, number, number];
}

interface IRefineRecoveryResectionEvaluateResult {
  cost: number;
  rows: number[][];
  right: number[];
}

interface IRefineRecoveryCameraPose {
  rotation: number[];
  translation: [number, number, number];
}

interface IRefineRecoveryCameraPosePrepared {
  rows: number[][];
  right: number[];
  scales: number[];
  gradient: number;
}

/* A point at infinity has no triangulated position. */
// Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
function isInfinite(value: number): boolean {
  return Math.abs(value) === Infinity;
}

/* Finite calibration can overflow the forward action, which leaves no image evidence. */
function projectCalibratedPoint(
  matrix: readonly number[],
  vector: readonly number[],
): [number, number, number] | null {
  try {
    return AutoMovieEngineMatrix3.apply(matrix, vector);
  } catch (error: unknown) {
    if (!AutoMovieRecoveryCameraMap.isCameraNumericalRefusal(error)) throw error;
    return null;
  }
}

/*
 * Measure the resolved angle between calibrated free rays in the first frame.
 */
function measureParallax(
  first: readonly [number, number, number],
  second: readonly [number, number, number],
  rotation: readonly number[],
): number | null {
  // A free ray rotates into the first frame without a camera-centre shift.
  const backward: [number, number, number] = AutoMovieEngineMatrix3.apply(
    AutoMovieEngineMatrix3.transpose(rotation),
    second,
  );
  const norm1: number = Math.hypot(...first);
  const norm2: number = Math.hypot(...backward);
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (norm1 <= 0 || norm2 <= 0 || norm1 === Infinity || norm2 === Infinity)
    return null;
  const unit1: IAutoMovieVector3 = {
    x: first[0] / norm1,
    y: first[1] / norm1,
    z: first[2] / norm1,
  };
  const unit2: IAutoMovieVector3 = {
    x: backward[0] / norm2,
    y: backward[1] / norm2,
    z: backward[2] / norm2,
  };
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(unit1, unit2);
  const sine: number = Math.hypot(cross.x, cross.y, cross.z);
  if (sine <= PARALLEL_RAY_RESOLUTION) return null;
  return Math.atan2(sine, AutoMovieEngineVector3.dot(unit1, unit2));
}
