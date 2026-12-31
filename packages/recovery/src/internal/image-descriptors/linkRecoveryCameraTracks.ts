import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
} from "../contracts";

import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import { groupRecoveryCameraTracks } from "./groupRecoveryCameraTracks";

/**
 * Link reciprocal appearance matches into tracks in source view order.
 *
 * The id of a track is that of its first feature, whatever the order of the pairs.
 */
export function linkRecoveryCameraTracks(
  features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
  pairs: readonly IAutoMovieRecoveryTrackPair[],
  budget: IAutoMovieRecoveryCameraMapBudget,
): IAutoMovieResult<IAutoMovieRecoveryTrackLinkage, IAutoMovieRecoveryError.ICameraBudget, null> {
  const offsets: number[] = [0];
  for (const feature of features)
    offsets.push(offsets[offsets.length - 1]! + feature.points.length);
  const links: [number, number][] = [];
  const linked: Set<number> = new Set<number>();
  for (const pair of pairs) {
    const reverse: Set<string> = new Set(
      pair.reverse.map(
        (match: (typeof pair.reverse)[number]): string =>
          `${match.secondIndex}:${match.firstIndex}`,
      ),
    );
    for (const match of pair.forward)
      if (reverse.has(`${match.firstIndex}:${match.secondIndex}`)) {
        const a: number = offsets[pair.first]! + match.firstIndex,
          b: number = offsets[pair.second]! + match.secondIndex;
        links.push([a, b]);
        linked.add(a);
        linked.add(b);
        if (linked.size > budget.maxObservations)
          return refuseRecoveryCameraBudget(
            "$input.budget.maxObservations", linked.size, budget.maxObservations,
            "camera-map: linked observation budget exhausted",
          );
      }
  }
  return groupRecoveryCameraTracks(features, offsets, linked, links, budget);
}
