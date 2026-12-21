import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageFeaturesMatching,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  countRecoveryImageDescriptorComparisons,
} from "../image-descriptors/countRecoveryImageDescriptorComparisons";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";

/**
 * Match two admitted descriptor populations by unique reciprocal nearest
 * choices and a strict first-to-second distance ratio.
 */
export function matchRecoveryImageFeatures(
  first: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult["points"][number][],
  second: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult["points"][number][],
  ratio: number,
  maxPairs: number,
  path: string = "$input.maxPairs",
  pairs: number = countRecoveryImageDescriptorComparisons(
    first.length,
    second.length,
  ),
): IAutoMovieResult<IAutoMovieRecoveryImageFeaturesMatching.IResult, IAutoMovieRecoveryError.IUndecided, null> {
  if (pairs > maxPairs)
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
      // (Marius Muja and David G. Lowe, BSD). Check every four channels
      // but preserve the scalar sum order. Remaining squares cannot lower
      // the sum, and both runner-up updates require strict improvement.
      const cutoff: number = Math.max(forwardSecond[i]!, reverseSecond[j]!);
      let squared: number = 0;
      for (let channel: number = 0; channel < 128; channel += 4) {
        const a: number = source[channel]! - target[channel]!;
        const b: number = source[channel + 1]! - target[channel + 1]!;
        const c: number = source[channel + 2]! - target[channel + 2]!;
        const d: number = source[channel + 3]! - target[channel + 3]!;
        squared += a * a;
        squared += b * b;
        squared += c * c;
        squared += d * d;
        if (squared >= cutoff) break;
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
      j < 0 ||
      reverseIndex[j] !== i ||
      reverse[j]! >= reverseSecond[j]! ||
      forward[i]! >= ratio * ratio * forwardSecond[i]!
    )
      continue;
    matches.push({
      firstIndex: i,
      secondIndex: j,
      first: [first[i]!.point[0], first[i]!.point[1]],
      second: [second[j]!.point[0], second[j]!.point[1]],
      squaredDescriptorDistance: forward[i]!,
      descriptorDistanceRatio: Math.sqrt(forward[i]! / forwardSecond[i]!),
    });
  }
  return { success: true, value: matches };
}
