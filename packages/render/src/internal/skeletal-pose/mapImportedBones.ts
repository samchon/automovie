import { AutoMovieIngestExternalModel } from "@automovie/exchange";
import type * as THREE from "three";

/**
 * Map loaded glTF/VRM nodes onto the requested joints.
 *
 * Names are lowercased, Mixamo prefixes and separators are removed, and common
 * Blender and Mixamo aliases map to normalized slots. The first
 * requested slot for a normalized name and the first loaded node for each slot
 * win, so separate clothing skins cannot replace the body rig accidentally.
 */
export function mapImportedBones(
  object: THREE.Object3D,
  slots: readonly string[],
): Map<string, THREE.Object3D> {
  const resolve: (name: string) => string | undefined =
    AutoMovieIngestExternalModel.boneResolver(slots);
  const bones: Map<string, THREE.Object3D> = new Map();
  object.traverse((node: THREE.Object3D): void => {
    const slot: string | undefined = resolve(node.name);
    if (slot !== undefined && bones.has(slot) === false) bones.set(slot, node);
  });
  return bones;
}
