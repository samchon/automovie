import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryCameraSetObservation,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeatureExtractor,
} from "../contracts";

import { matchRecoveryImageFeatures } from "../camera-tracks/matchRecoveryImageFeatures";
import { RECOVERY_SCALE_SPACE_EXTRACTOR } from "../image-descriptors/RECOVERY_SCALE_SPACE_EXTRACTOR";
import {
  countRecoveryImageDescriptorComparisons,
} from "../image-descriptors/countRecoveryImageDescriptorComparisons";
import { observeRecoveryImageFeatures } from "../image-descriptors/observeRecoveryImageFeatures";
import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";

/**
 * Extract features from every admitted resident RGB8 view and match every
 * view pair in both directions.
 */
export function observeRecoveryCameraSet(
  views: readonly IAutoMovieRecoveryCameraView[],
  policy: IAutoMovieRecoveryCameraPolicy,
  budget: IAutoMovieRecoveryCameraBudget,
  maximumComparisons: number,
  checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
  extractor: IAutoMovieRecoveryImageFeatureExtractor = RECOVERY_SCALE_SPACE_EXTRACTOR,
  budgetPath: string = "$input.budget",
  maximumPath: string = "$input.maximumComparisons",
): IAutoMovieResult<IAutoMovieRecoveryCameraSetObservation, IAutoMovieRecoveryError, IAutoMovieRecoveryCameraSetObservation | null> {
  const value: IAutoMovieRecoveryCameraSetObservation = {
    features: [],
    pairs: [],
    descriptorComparisons: 0,
  };
  const { features, pairs }: IAutoMovieRecoveryCameraSetObservation = value;
  function interrupted(
    failure: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError>,
  ): IAutoMovieResult.IFailure<IAutoMovieRecoveryCameraSetObservation | null, IAutoMovieRecoveryError> {
    return { ...failure, value: features.length === 0 ? null : value };
  }
  let descriptors: number = 0;
  for (const view of views) {
    const polled: ReturnType<typeof checkpoint> = checkpoint(
      "image-features",
      features.length,
      views.length,
    );
    if (polled?.success === false) return interrupted(polled);
    const extracted: ReturnType<typeof observeRecoveryImageFeatures> = observeRecoveryImageFeatures(
      view,
      policy,
      budget,
      extractor,
      budgetPath,
    );
    if (!extracted.success) return interrupted(extracted);
    features.push(extracted.value);
    descriptors += extracted.value.points.length;
  }
  const extracted: ReturnType<typeof checkpoint> = checkpoint(
    "image-features",
    views.length,
    views.length,
  );
  if (extracted?.success === false) return interrupted(extracted);
  // Each eligible target compares against every descriptor outside its own view.
  let required: number = 0;
  for (const feature of features)
    required +=
      countRecoveryImageDescriptorComparisons(descriptors - feature.points.length, feature.points.length);
  if (required > maximumComparisons)
    return interrupted(refuseRecoveryCameraBudget(
      maximumPath, required, maximumComparisons, "camera-map: aggregate descriptor pair budget exhausted",
    ));
  const path: string = `${budgetPath}.maxDescriptorPairs`;
  const pairCount: number = (views.length * (views.length - 1)) / 2;
  function match(
    source: number,
    target: number,
    opposite?: (typeof pairs)[number]["reverse"],
  ): ReturnType<typeof matchRecoveryImageFeatures> {
    const first: (typeof features)[number] = features[source]!;
    const second: (typeof features)[number] = features[target]!;
    const count: number = countRecoveryImageDescriptorComparisons(
      first.points.length,
      second.points.length,
    );
    const result: ReturnType<typeof matchRecoveryImageFeatures> = matchRecoveryImageFeatures(
      first,
      second,
      policy.descriptorDistanceRatio,
      budget.maxDescriptorPairs,
      path,
      count,
      opposite,
    );
    if (result.success) value.descriptorComparisons += count;
    return result;
  }
  for (let first: number = 0; first < views.length; first++)
    for (let second: number = first + 1; second < views.length; second++) {
      const polled: ReturnType<typeof checkpoint> = checkpoint(
        "descriptor-matching",
        pairs.length,
        pairCount,
      );
      if (polled?.success === false) return interrupted(polled);
      const opposite: (typeof pairs)[number]["reverse"] = [];
      // At least two targets are needed for a ratio. With a singleton
      // second view only the reverse pass can have any work to do.
      const forward = match(first, second, opposite);
      if (!forward.success) return interrupted(forward);
      if (features[second]!.points.length < 2) {
        const reverse = match(second, first);
        if (!reverse.success) return interrupted(reverse);
        pairs.push({
          first,
          second,
          forward: forward.value,
          reverse: reverse.value,
        });
      } else {
        // Budgets count directed comparisons, even when both rankings
        // were updated by the same physical descriptor read.
        value.descriptorComparisons += countRecoveryImageDescriptorComparisons(
          features[second]!.points.length, features[first]!.points.length,
        );
        pairs.push({
          first,
          second,
          forward: forward.value,
          reverse: opposite,
        });
      }
    }
  const finished: ReturnType<typeof checkpoint> = checkpoint(
    "descriptor-matching",
    pairCount,
    pairCount,
  );
  return finished?.success === false
    ? interrupted(finished)
    : { success: true, value };
}
