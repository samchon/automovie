import type * as THREE from "three";

import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { applyDualQuaternionSkinning } from "./applyDualQuaternionSkinning";
import { eightSlotLinearSkinningVertex } from "./eightSlotLinearSkinningVertex";

/**
 * Enable eight-influence skinning (`skinIndex1` / `skinWeight1`, glTF 2.0
 * `JOINTS_1` / `WEIGHTS_1` and Godot `ARRAY_FLAG_USE_8_BONE_WEIGHTS`) on a
 * material, for either dual-quaternion or linear blend skinning.
 */
export function applyEightSlotSkinning(
  material: THREE.Material,
  dualQuaternion: boolean,
): void {
  material.defines = {
    ...(material.defines ?? {}),
    AUTOMOVIE_SKINNING_8: 1,
  };
  if (dualQuaternion) {
    applyDualQuaternionSkinning(material);
    return;
  }
  addReadableVertexPatch(material, {
    key: "automovie-eight-slot-linear-skinning",
    apply: (shader: { vertexShader: string }): void => {
      shader.vertexShader = eightSlotLinearSkinningVertex(shader.vertexShader);
    },
  });
}
