import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { findHumanLayer } from "../../performance-layers/findHumanLayer";
import { readHumanLayerAnchors } from "../../performance-layers/readHumanLayerAnchors";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/** Offer placed layer anchors as cue tracks to the resolver. */
export function cuedLayers(
  self: IHumanPerformanceState,
): IHumanPerformanceState["cues"] {
  const cues: Record<string, readonly IAutoMovieScheduleCue[]> = {};
  for (const anchor of readHumanLayerAnchors(self, true))
    cues[anchor] = findHumanLayer(self, anchor)!.cues!;
  return cues;
}
