import type {
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraPolicy,
} from "@automovie/interface";

/**
 * Admit the shared two-view feature, matching and qualification controls
 * before building a camera chart or observing borrowed pixels.
 */
export function assertRecoveryCameraSeedControls(
  policy: IAutoMovieRecoveryCameraPolicy,
  budget: IAutoMovieRecoveryCameraBudget,
): void {
  if (
    policy.minimumCornerResponse <= 0 ||
    !insideUnitInterval(policy.suppressionRobustness) ||
    !insideUnitInterval(policy.descriptorDistanceRatio) ||
    policy.maximumSampsonErrorPx <= 0 ||
    !insideUnitInterval(policy.samplingConfidence) ||
    policy.samplingSeed < 0 ||
    policy.samplingSeed > 0xffffffff ||
    policy.minimumInliers < 8 ||
    !positiveFraction(policy.minimumInlierFraction) ||
    policy.maximumMedianErrorPx <= 0 ||
    policy.maximumP90ErrorPx <= 0 ||
    !positiveFraction(policy.minimumPositiveDepthFraction) ||
    policy.minimumParallaxRadians <= 0 ||
    !positiveFraction(policy.maximumHomographyOverlapFraction) ||
    policy.maximumHomographyTransferPx <= 0 ||
    policy.minimumDesignSingularRatio <= 0 ||
    policy.refinementLossScalePx <= 0
  )
    throw new Error("camera-admission: invalid seed policy");
  if (
    [
      budget.maxPixels,
      budget.maxCandidates,
      budget.maxFeatures,
      budget.maxPyramidLevels,
      budget.maxDescriptorPairs,
      budget.maxRansacTrials,
      budget.minimumRansacTrials,
      budget.maxLocalRefinements,
      budget.maxRefinementIterations,
      budget.maxSingularSweeps,
    ].some((limit: number): boolean => limit < 1) ||
    budget.maxFeatures > budget.maxCandidates ||
    budget.minimumRansacTrials > budget.maxRansacTrials
  )
    throw new Error("camera-admission: invalid seed budget");
}

function insideUnitInterval(value: number): boolean {
  return value > 0 && value < 1;
}

function positiveFraction(value: number): boolean {
  return value > 0 && value <= 1;
}
