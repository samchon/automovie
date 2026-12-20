import { AutoMovieIngestExternalModel } from "@automovie/exchange";
import type { AutoMovieHumanoidBone } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Map loaded glTF/VRM nodes onto requested humanoid slots.
 *
 * Names are lowercased, Mixamo prefixes and separators are removed, and common
 * Blender, Mixamo and Unreal aliases map to normalized slots. The first
 * requested slot for a normalized name and the first loaded node for each slot
 * win, so separate clothing skins cannot replace the body rig accidentally.
 */
export function mapImportedHumanoidBones(
  object: THREE.Object3D,
  slots: readonly AutoMovieHumanoidBone[],
): Map<AutoMovieHumanoidBone, THREE.Object3D> {
  const resolve: (name: string) => AutoMovieHumanoidBone | undefined =
    AutoMovieIngestExternalModel.boneResolver(slots);
  const bones: Map<AutoMovieHumanoidBone, THREE.Object3D> = new Map();
  object.traverse((node: THREE.Object3D): void => {
    const slot: AutoMovieHumanoidBone | undefined = resolve(node.name);
    if (slot !== undefined && bones.has(slot) === false)
      bones.set(slot, node);
  });
  return bones;
}
