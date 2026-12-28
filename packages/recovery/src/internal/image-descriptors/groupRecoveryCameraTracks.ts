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
} from "../contracts";

import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";

const labelDisjointSet = AutoMovieGeometryDisjointSetOperations.labelDisjointSet;

/** Assemble reciprocal links in source order, consuming the private link list. */
export function groupRecoveryCameraTracks(
  features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
  offsets: readonly number[],
  linked: ReadonlySet<number>,
  links: [number, number][],
  budget: IAutoMovieRecoveryCameraMapBudget,
): IAutoMovieResult<IAutoMovieRecoveryTrackLinkage, IAutoMovieRecoveryError.ICameraBudget, null> {
  const nodes: number[] = [...linked].sort((a: number, b: number): number => a - b);
  const size: number = offsets[offsets.length - 1]!;
  // Two dense arrays cost two entries per feature. Remapping needs two entries
  // per linked feature for the rank map in addition to its parent and label.
  const compact: boolean = size > 2 * nodes.length;
  if (compact && nodes.length > 0) {
    const rank: Map<number, number> = new Map();
    for (let i: number = 0; i < nodes.length; i++) rank.set(nodes[i]!, i);
    for (const link of links) {
      link[0] = rank.get(link[0])!;
      link[1] = rank.get(link[1])!;
    }
  }
  const tracked: readonly number[] = nodes.length === 0
    ? []
    : labelDisjointSet(compact ? nodes.length : size, links);
  const grouped: Map<number, IAutoMovieRecoveryMapObservation[] | null> = new Map();
  let view: number = 0;
  let conflictingComponents: number = 0;
  for (let i: number = 0; i < nodes.length; i++) {
    const node: number = nodes[i]!;
    // Sorted ranks preserve each component's minimum original feature id.
    const root: number = compact ? nodes[tracked[i]!]! : tracked[node]!;
    let observations: IAutoMovieRecoveryMapObservation[] | null | undefined = grouped.get(root);
    if (observations === null) continue;
    if (observations === undefined) {
      if (grouped.size + 1 > budget.maxTracks)
        return refuseRecoveryCameraBudget(
          "$input.budget.maxTracks", grouped.size + 1, budget.maxTracks,
          "camera-map: linked track budget exhausted",
        );
      observations = [];
      grouped.set(root, observations);
    }
    while (node >= offsets[view + 1]!) view++;
    // Views never decrease, so a repeated view must be adjacent in its track.
    if (observations.at(-1)?.viewIndex === view) {
      grouped.set(root, null);
      conflictingComponents++;
      continue;
    }
    const featureIndex: number = node - offsets[view]!;
    observations.push({
      viewIndex: view,
      featureIndex,
      pixel: [...features[view]!.points[featureIndex]!.point],
    });
  }
  const tracks: IAutoMovieRecoveryTrackLinkage["tracks"] = [];
  for (const [id, observations] of grouped)
    if (observations !== null) tracks.push({ id, observations });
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
