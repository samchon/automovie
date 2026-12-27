import type {
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { capRecoverySetting } from "../operation-settings/capRecoverySetting";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";

/**
 * The feature, matching and qualification controls of a view pair with a
 * meaning in each. More features than candidates need no change, since the
 * candidates bound them.
 *
 * @param found Takes a finding for each replaced control.
 * @param paths Where the input holds the controls.
 */
export function settleRecoveryCameraSeedControls(
  policy: IAutoMovieRecoveryCameraPolicy,
  budget: IAutoMovieRecoveryCameraBudget,
  found: { push(finding: IAutoMovieRecoveryError.IAdmission): unknown },
  paths: { policy: string; budget: string } = {
    policy: "$input.policy",
    budget: "$input.budget",
  },
): { policy: IAutoMovieRecoveryCameraPolicy; budget: IAutoMovieRecoveryCameraBudget } {
  return {
    policy: settleRecoverySettings(
      policy,
      paths.policy,
      [
        "minimumFeatureContrast",
        "maximumFeatureEdgeRatio",
        "suppressionRobustness",
        "descriptorDistanceRatio",
        "maximumSampsonErrorPx",
        "samplingConfidence",
        "samplingSeed",
        "minimumInliers",
        "minimumInlierFraction",
        "maximumMedianErrorPx",
        "maximumP90ErrorPx",
        "minimumPositiveDepthFraction",
        "minimumParallaxRadians",
        "maximumHomographyOverlapFraction",
        "maximumHomographyTransferPx",
        "minimumDesignSingularRatio",
        "refinementLossScalePx",
      ],
      found,
    ),
    budget: capRecoverySetting(
      settleRecoverySettings(
        budget,
        paths.budget,
        [
          "maxPixels",
          "maxCandidates",
          "maxFeatures",
          "maxDescriptorPairs",
          "maxRansacTrials",
          "minimumRansacTrials",
          "maxLocalRefinements",
          "maxRefinementIterations",
          "maxSingularSweeps",
        ],
        found,
      ),
      paths.budget,
      "minimumRansacTrials",
      "maxRansacTrials",
      found,
    ),
  };
}
