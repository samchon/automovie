import type {
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";
import type * as THREE from "three";

/**
 * Ids that claim a drawable and resolved to no object, in the mask's own
 * ascending order. An entry without nodes only owns others, or is one slot of
 * an instance set, and claims no object of its own. The caller retains the
 * roots and palette.
 */
export function unresolvedOf(
  mask: IAutoMovieSemanticMask,
  roots: ReadonlyMap<THREE.Object3D, IAutoMovieSemanticMaskEntry>,
): string[] {
  const resolved: Set<string> = new Set<string>();
  for (const entry of roots.values()) resolved.add(entry.id);
  return mask.entries
    .filter(
      (entry: IAutoMovieSemanticMaskEntry): boolean =>
        entry.nodes.length !== 0 && !resolved.has(entry.id),
    )
    .map((entry: IAutoMovieSemanticMaskEntry): string => entry.id);
}
