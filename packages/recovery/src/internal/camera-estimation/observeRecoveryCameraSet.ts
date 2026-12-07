import type {
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryCameraSetObservation,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryImageFeaturesExtraction,
} from "@automovie/interface";
import { matchRecoveryImageFeatures } from "../camera-tracks/matchRecoveryImageFeatures";
import {
  countRecoveryImageDescriptorComparisons,
} from "../image-descriptors/countRecoveryImageDescriptorComparisons";
import {
  extractRecoveryImageFeatures,
} from "../image-descriptors/extractRecoveryImageFeatures";

/**
 * Extract features from every admitted resident RGB8 view and match every
 * view pair in both directions.
 */
export function observeRecoveryCameraSet(
  views: readonly IAutoMovieRecoveryCameraView[],
  policy: IAutoMovieRecoveryCameraPolicy,
  budget: IAutoMovieRecoveryCameraBudget,
  maximumComparisons: number,
  checkpoint: (phase: string, completed: number, total: number) => void,
): IAutoMovieRecoveryCameraSetObservation {
  const features: IAutoMovieRecoveryImageFeaturesExtraction.IResult[] = [];
  for (const view of views) {
    checkpoint("image-features", features.length, views.length);
    features.push(
      extractRecoveryImageFeatures(view, policy, budget),
    );
  }
  checkpoint("image-features", views.length, views.length);
  let descriptorComparisons: number = 0;
  for (let first: number = 0; first < views.length; first++)
    for (let second: number = first + 1; second < views.length; second++) {
      const firstCount: number = features[first]!.points.length,
        secondCount: number = features[second]!.points.length;
      descriptorComparisons +=
        countRecoveryImageDescriptorComparisons(firstCount, secondCount) +
        countRecoveryImageDescriptorComparisons(secondCount, firstCount);
    }
  const pairCount: number = (views.length * (views.length - 1)) / 2;
  if (descriptorComparisons > maximumComparisons)
    throw new Error("camera-map: aggregate descriptor pair budget exhausted");
  const pairs: IAutoMovieRecoveryCameraSetObservation["pairs"] = [];
  for (let first: number = 0; first < views.length; first++)
    for (let second: number = first + 1; second < views.length; second++) {
      checkpoint("descriptor-matching", pairs.length, pairCount);
      pairs.push({
        first,
        second,
        forward: matchRecoveryImageFeatures(
          features[first]!.points,
          features[second]!.points,
          policy.descriptorDistanceRatio,
          budget.maxDescriptorPairs,
        ),
        reverse: matchRecoveryImageFeatures(
          features[second]!.points,
          features[first]!.points,
          policy.descriptorDistanceRatio,
          budget.maxDescriptorPairs,
        ),
      });
    }
  checkpoint("descriptor-matching", pairCount, pairCount);
  return { features, pairs, descriptorComparisons };
}
