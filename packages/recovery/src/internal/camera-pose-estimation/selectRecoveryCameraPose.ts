import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPointTriangulation,
  IAutoMovieRecoveryCameraPoseSelection,
  IAutoMovieRecoveryEpipolarMatrixCalibrate,
} from "../contracts";

import {
  triangulateRecoveryCameraPoint,
} from "../camera-calibration/triangulateRecoveryCameraPoint";
import {
  calibrateRecoveryEpipolarMatrix,
} from "../image-calibration/calibrateRecoveryEpipolarMatrix";

import { placeRecoveryRanks } from "../image-calibration/placeRecoveryRanks";

/**
 * Evaluate all four calibrated relative-pose branches on the same nonempty
 * image correspondence set.
 */
export function selectRecoveryCameraPose(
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
    calibrateRecoveryEpipolarMatrix(fundamental, first, second, maxSweeps);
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
        triangulateRecoveryCameraPoint(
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
  const middle: number = (best.angles.length - 1) / 2;
  if (best.angles.length > 1)
    placeRecoveryRanks(best.angles, [Math.floor(middle), Math.ceil(middle)]);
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
