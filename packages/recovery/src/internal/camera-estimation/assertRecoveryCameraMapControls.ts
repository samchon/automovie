import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
} from "@automovie/interface";

/**
 * Admit point, resection and joint-fit controls shared by the fixed triad and
 * incremental camera scene. A valid small cap can still exhaust a later phase.
 */
export function assertRecoveryCameraMapControls(
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraMapBudget,
): void {
  if (
    policy.maximumReprojectionErrorPx <= 0 ||
    policy.minimumPointParallaxDegrees <= 0 ||
    policy.minimumPointParallaxDegrees >= 90 ||
    policy.minimumResectionInliers < 6 ||
    policy.minimumResectionInlierFraction <= 0 ||
    policy.minimumResectionInlierFraction > 1 ||
    !insideUnitInterval(policy.samplingConfidence) ||
    policy.samplingSeed < 0 ||
    policy.samplingSeed > 0xffffffff ||
    !insideUnitInterval(policy.minimumDesignSingularRatio) ||
    policy.maximumDltNullRatio < 0 ||
    policy.maximumDltNullRatio >= 1 ||
    !insideUnitInterval(policy.maximumRotationProjectionError) ||
    policy.lossScalePx <= 0
  )
    throw new Error("camera-admission: invalid map policy");
  if (
    [
      budget.maxPixels,
      budget.maxDescriptorPairs,
      budget.maxTracks,
      budget.maxObservations,
      budget.maxResectionTrials,
      budget.minimumResectionTrials,
      budget.maxLocalRefinements,
      budget.maxRefinementIterations,
      budget.maxLinearEntries,
      budget.maxSingularSweeps,
    ].some((limit: number): boolean => limit < 1) ||
    budget.minimumResectionTrials > budget.maxResectionTrials
  )
    throw new Error("camera-admission: invalid map budget");
}

function insideUnitInterval(value: number): boolean {
  return value > 0 && value < 1;
}
