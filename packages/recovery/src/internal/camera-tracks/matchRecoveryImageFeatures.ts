import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageFeaturesMatching,
} from "../contracts";

import {
  countRecoveryImageDescriptorComparisons,
} from "../image-descriptors/countRecoveryImageDescriptorComparisons";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";

/**
 * Match two admitted descriptor populations by unique reciprocal nearest
 * choices and a strict first-to-second distance ratio. Both populations must
 * come from one extractor, because distances between two methods mean nothing.
 *
 * @reference [FLANN](https://github.com/flann-lib/flann): the sum left early, four
 * channels at a time
 */
export function matchRecoveryImageFeatures(
  one: Pick<IAutoMovieRecoveryImageFeaturesExtraction.IResult, "extractor" | "points">,
  other: Pick<IAutoMovieRecoveryImageFeaturesExtraction.IResult, "extractor" | "points">,
  ratio: number,
  maxPairs: number,
  path: string = "$input.maxPairs",
  pairs: number = countRecoveryImageDescriptorComparisons(
    one.points.length,
    other.points.length,
  ),
  /** Where the caller also needs the opposite direction, in the second picture's order. */
  opposite?: IAutoMovieRecoveryImageFeaturesMatching.IResult,
): IAutoMovieResult<
  IAutoMovieRecoveryImageFeaturesMatching.IResult,
  IAutoMovieRecoveryError.IUndecided | IAutoMovieRecoveryError.IAdmission,
  null
> {
  if (one.extractor !== other.extractor)
    return refuseRecoveryAdmission(
      "$input.second.extractor", other.extractor,
      `Features of the same extractor as the first population, "${one.extractor}".`,
      "camera-matches: features of two extractors cannot be compared",
      "Observe both pictures with one extractor.",
    );
  if (ratio > 0 && ratio <= 1) {
    // Valid first-to-second distance ratio in (0, 1].
  } else
    return refuseRecoveryAdmission(
      "$input.ratio",
      ratio,
      "A finite distance ratio in (0, 1].",
      "camera-matches: distance ratio must lie in (0, 1]",
      "Supply a finite ratio in (0, 1].",
    );
  if (Number.isSafeInteger(maxPairs) && maxPairs >= 0) {
    // Valid nonnegative integer comparison budget.
  } else
    return refuseRecoveryAdmission(
      path,
      maxPairs,
      "A finite nonnegative integer descriptor comparison budget.",
      "camera-matches: nonnegative integer pair budget required",
      "Supply a finite nonnegative integer maxPairs.",
    );
  const first: typeof one.points = one.points,
    second: typeof other.points = other.points;
  if (pairs >= 0 && pairs <= maxPairs) {
    // Comparison workload fits the declared budget.
  } else
    return undecidedRecoveryFinding(
      path,
      { termination: "exhausted", required: pairs, limit: maxPairs, unit: "pairs" },
      "The requested descriptor comparisons fit the declared pair budget.",
      "camera-matches: descriptor pair budget exhausted",
      "Increase maxPairs or reduce the number of extracted descriptors.",
    );
  if (pairs === 0) return { success: true, value: [] };
  const forward: Float64Array = new Float64Array(first.length).fill(Infinity);
  const forwardSecond: Float64Array = new Float64Array(first.length).fill(
    Infinity,
  );
  const forwardIndex: Int32Array = new Int32Array(first.length).fill(-1);
  const reverse: Float64Array = new Float64Array(second.length).fill(Infinity);
  const reverseSecond: Float64Array = new Float64Array(second.length).fill(
    Infinity,
  );
  const reverseIndex: Int32Array = new Int32Array(second.length).fill(-1);
  for (let i: number = 0; i < first.length; i++) {
    const source: Float64Array = first[i]!.descriptor;
    for (let j: number = 0; j < second.length; j++) {
      const target: Float64Array = second[j]!.descriptor;
      // FLANN 1.9.2, src/cpp/flann/algorithms/dist.h, L2::operator()
      // (Marius Muja and David G. Lowe, BSD). Check after every
      // four channels. Remaining squares cannot lower the sum, and both
      // runner-up updates require strict improvement.
      const cutoff: number = Math.max(forwardSecond[i]!, reverseSecond[j]!);
      let squared: number = 0;
      for (let channel: number = 0; channel < source.length; channel++) {
        const difference: number = source[channel]! - target[channel]!;
        squared += difference * difference;
        if (channel % 4 === 3 && squared >= cutoff) break;
      }
      if (squared < forward[i]!) {
        forwardSecond[i] = forward[i]!;
        forward[i] = squared;
        forwardIndex[i] = j;
      } else if (squared < forwardSecond[i]!) forwardSecond[i] = squared;
      if (squared < reverse[j]!) {
        reverseSecond[j] = reverse[j]!;
        reverse[j] = squared;
        reverseIndex[j] = i;
      } else if (squared < reverseSecond[j]!) reverseSecond[j] = squared;
    }
  }
  const matches: IAutoMovieRecoveryImageFeaturesMatching.IResult = [];
  for (let i: number = 0; i < first.length; i++) {
    const j: number = forwardIndex[i]!;
    if (
      j >= 0 &&
      reverseIndex[j] === i &&
      reverse[j]! < reverseSecond[j]! &&
      forward[i]! < ratio * ratio * forwardSecond[i]!
    ) {
      matches.push({
        firstIndex: i,
        secondIndex: j,
        first: [first[i]!.point[0], first[i]!.point[1]],
        second: [second[j]!.point[0], second[j]!.point[1]],
        squaredDescriptorDistance: forward[i]!,
        descriptorDistanceRatio: Math.sqrt(forward[i]! / forwardSecond[i]!),
      });
    }
  }
  if (opposite && first.length >= 2) {
    for (let j: number = 0; j < second.length; ++j) {
      const i: number = reverseIndex[j]!;
      if (
        i >= 0 &&
        forwardIndex[i] === j &&
        forward[i]! < forwardSecond[i]! &&
        reverse[j]! < ratio * ratio * reverseSecond[j]!
      )
        opposite.push({
          firstIndex: j,
          secondIndex: i,
          first: [second[j]!.point[0], second[j]!.point[1]],
          second: [first[i]!.point[0], first[i]!.point[1]],
          squaredDescriptorDistance: reverse[j]!,
          descriptorDistanceRatio: Math.sqrt(reverse[j]! / reverseSecond[j]!),
        });
    }
  }
  return { success: true, value: matches };
}
