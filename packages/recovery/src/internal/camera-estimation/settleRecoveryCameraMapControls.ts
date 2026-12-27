import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { capRecoverySetting } from "../operation-settings/capRecoverySetting";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";

/**
 * The point, resection and joint-fit controls of a camera map with a meaning in
 * each. A small cap keeps its meaning and can still exhaust a later phase.
 *
 * @param found Takes a finding for each replaced control.
 */
export function settleRecoveryCameraMapControls<Budget extends IAutoMovieRecoveryCameraMapBudget>(
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: Budget,
  found: { push(finding: IAutoMovieRecoveryError.IAdmission): unknown },
): { policy: IAutoMovieRecoveryCameraMapPolicy; budget: Budget } {
  return {
    policy: settleRecoverySettings(
      policy,
      "$input.policy",
      [
        "maximumReprojectionErrorPx",
        "minimumPointParallaxRadians",
        "minimumResectionInliers",
        "minimumResectionInlierFraction",
        "samplingConfidence",
        "samplingSeed",
        "minimumDesignSingularRatio",
        "maximumDltNullRatio",
        "lossScalePx",
      ],
      found,
    ),
    budget: capRecoverySetting(
      settleRecoverySettings(
        budget,
        "$input.budget",
        [
          "maxPixels",
          "maxDescriptorPairs",
          "maxTracks",
          "maxObservations",
          "maxResectionTrials",
          "minimumResectionTrials",
          "maxLocalRefinements",
          "maxRefinementIterations",
          "maxSingularSweeps",
          "maxLinearEntries",
          "maxResidentLinearEntries",
        ],
        found,
      ),
      "$input.budget",
      "minimumResectionTrials",
      "maxResectionTrials",
      found,
    ),
  };
}
