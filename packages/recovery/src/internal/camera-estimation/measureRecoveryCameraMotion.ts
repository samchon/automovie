import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraPoseSelection,
  IAutoMovieRecoveryCameraResidualsScore,
  IAutoMovieRecoveryEpipolarErrorsMeasurement,
} from "../contracts";

import {
  selectRecoveryCameraPose,
} from "../camera-pose-estimation/selectRecoveryCameraPose";
import {
  measureRecoveryEpipolarErrors,
} from "../image-calibration/measureRecoveryEpipolarErrors";
import {
  scoreRecoveryCameraResiduals,
} from "../image-calibration/scoreRecoveryCameraResiduals";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import type { IRecoveryCameraMotionMeasurement } from "./IRecoveryCameraMotionMeasurement";

/**
 * Measure depth, parallax and pixel errors of the motion behind an epipolar
 * matrix on its supporting pairs, and hold them against the policy.
 */
export function measureRecoveryCameraMotion(
  matrix: readonly number[],
  indices: readonly number[],
  first: readonly (readonly [number, number])[],
  second: readonly (readonly [number, number])[],
  charts: readonly [IAutoMovieRecoveryCameraChartCreation.IResult, IAutoMovieRecoveryCameraChartCreation.IResult],
  policy: IAutoMovieRecoveryCameraPairInput["policy"],
  budget: IAutoMovieRecoveryCameraPairInput["budget"],
): IRecoveryCameraMotionMeasurement {
  const reasons: string[] = [];
  let pose: IAutoMovieRecoveryCameraPoseSelection.IResult;
  let errors: IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult;
  try {
    pose = selectRecoveryCameraPose(
      matrix,
      indices.map((at: number): readonly [number, number] => first[at]!),
      indices.map((at: number): readonly [number, number] => second[at]!),
      charts[0],
      charts[1],
      policy.minimumDesignSingularRatio,
      budget.maxSingularSweeps,
    );
    errors = measureRecoveryEpipolarErrors(pose.fundamental, first, second);
  } catch (error: unknown) {
    if (readRecoverySolverRefusal(error) === null) throw error;
    return {
      pose: null,
      supportKept: true,
      medianSymmetricPointLinePx: null,
      p90SymmetricPointLinePx: null,
      reasons: ["unresolved-final-pose"],
    };
  }
  if (!pose.uniqueWinner) reasons.push("pose-ambiguity");
  if (pose.positiveDepthFraction < policy.minimumPositiveDepthFraction)
    reasons.push("cheirality");
  if (
    pose.medianParallaxRadians === null ||
    pose.medianParallaxRadians < policy.minimumParallaxRadians
  )
    reasons.push("low-parallax");
  let next: number = 0;
  for (let at = 0; at < errors.length; at++) {
    const residual: number | undefined = errors[at]?.signedSampsonPx;
    if (residual !== undefined && Math.abs(residual) <= policy.maximumSampsonErrorPx) {
      if (indices[next] !== at) {
        next = -1;
        break;
      }
      next++;
    }
  }
  const supportKept: boolean = next === indices.length;
  if (!supportKept) reasons.push("final-essential-support-changed");
  if (indices.some((at: number): boolean => errors[at] === null))
    reasons.push("undefined-final-epipolar-lines");
  // Retain every finite final inlier error, including errors above the policy
  // limits. Applying those limits here would conceal the failing tail.
  const { medianPx, p90Px }: IAutoMovieRecoveryCameraResidualsScore.IResult = scoreRecoveryCameraResiduals(
    indices.map(
      (at: number): number | null => errors[at]?.symmetricPointLinePx ?? null,
    ),
    Number.MAX_VALUE,
  );
  if (
    medianPx === null ||
    p90Px === null ||
    medianPx > policy.maximumMedianErrorPx ||
    p90Px > policy.maximumP90ErrorPx
  )
    reasons.push("calibrated-pixel-residual");
  return {
    pose,
    supportKept,
    medianSymmetricPointLinePx: medianPx,
    p90SymmetricPointLinePx: p90Px,
    reasons,
  };
}
