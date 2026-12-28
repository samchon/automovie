import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
} from "../contracts";

import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";

const labelDisjointSet = AutoMovieGeometryDisjointSetOperations.labelDisjointSet;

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
  const tracked: readonly number[] = labelDisjointSet(
    offsets[offsets.length - 1]!,
    links,
  );
  const grouped: Map<number, IAutoMovieRecoveryMapObservation[]> = new Map();
  for (const node of [...linked].sort(
    (a: number, b: number): number => a - b,
  )) {
    const root: number = tracked[node]!;
    let view: number = 0;
    while (node >= offsets[view + 1]!) view++;
    const featureIndex: number = node - offsets[view]!;
    const observations: IAutoMovieRecoveryMapObservation[] =
      grouped.get(root) ?? [];
    observations.push({
      viewIndex: view,
      featureIndex,
      pixel: [...features[view]!.points[featureIndex]!.point],
    });
    grouped.set(root, observations);
    if (grouped.size > budget.maxTracks)
      return refuseRecoveryCameraBudget(
        "$input.budget.maxTracks", grouped.size, budget.maxTracks,
        "camera-map: linked track budget exhausted",
      );
  }
  const tracks: IAutoMovieRecoveryTrackLinkage["tracks"] = [];
  let conflictingComponents: number = 0;
  for (const [id, observations] of grouped) {
    if (
      new Set(
        observations.map(
          (observation: IAutoMovieRecoveryMapObservation): number =>
            observation.viewIndex,
        ),
      ).size !== observations.length
    )
      conflictingComponents++;
    else tracks.push({ id, observations });
  }
  return {
    success: true,
    value: {
      tracks,
      linkedObservations: linked.size,
      components: grouped.size,
      conflictingComponents,
      intersectionMatches: links.length,
    },
  };
}
