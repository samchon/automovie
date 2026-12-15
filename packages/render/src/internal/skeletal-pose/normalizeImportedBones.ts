import type { AutoMovieHumanoidBone } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderImportedModelOptions } from "../../scene/mesh/IAutoMovieRenderImportedModelOptions";
import { isHumanoidBoneSlot } from "./isHumanoidBoneSlot";

/** Keep the supplied nodes of supported humanoid slots. */
export function normalizeImportedBones(
  input: IAutoMovieRenderImportedModelOptions["bones"],
): Map<AutoMovieHumanoidBone, THREE.Object3D> {
  const bones: Map<
    AutoMovieHumanoidBone,
    THREE.Object3D<THREE.Object3DEventMap>
  > = new Map<AutoMovieHumanoidBone, THREE.Object3D>();
  if (input === undefined) return bones;
  for (const [bone, node] of Object.entries(input))
    if (isHumanoidBoneSlot(bone) && node !== null && node !== undefined)
      bones.set(bone, node);
  return bones;
}
