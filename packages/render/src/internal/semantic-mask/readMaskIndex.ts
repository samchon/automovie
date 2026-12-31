import { AutoMovieGeometrySemanticMaskOperations } from "@automovie/geometry";
import type {
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";

import type { IMaskIndex } from "./IMaskIndex";

const INDICES: WeakMap<IAutoMovieSemanticMask, IMaskIndex> = new WeakMap();

/**
 * Index the entries of a mask once. Every member of a crowd is an entry, and a
 * drawn mask frame applies the mask again, so the index is kept for the mask.
 */
export function readMaskIndex(mask: IAutoMovieSemanticMask): IMaskIndex {
  let index: IMaskIndex | undefined = INDICES.get(mask);
  if (index !== undefined) return index;
  const members: Map<string, Map<number, IAutoMovieSemanticMaskEntry>> =
    new Map();
  const claiming: IAutoMovieSemanticMaskEntry[] = [];
  for (const entry of mask.entries) {
    if (entry.nodes.length !== 0) claiming.push(entry);
    if (entry.slot === null || entry.owner === null) continue;
    let slots: Map<number, IAutoMovieSemanticMaskEntry> | undefined =
      members.get(entry.owner);
    if (slots === undefined) {
      slots = new Map();
      members.set(entry.owner, slots);
    }
    slots.set(entry.slot.index, entry);
  }
  index = {
    byNode:
      AutoMovieGeometrySemanticMaskOperations.semanticMaskNodeIndex(mask),
    members,
    claiming,
  };
  INDICES.set(mask, index);
  return index;
}
