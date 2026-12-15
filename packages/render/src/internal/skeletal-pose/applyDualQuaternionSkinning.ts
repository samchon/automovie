import type * as THREE from "three";

import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { createDualQuaternionSkinningShaderPatch } from "./createDualQuaternionSkinningShaderPatch";

/**
 * Make a material draw skinned meshes with dual quaternion skinning instead
 * of Three's linear blend. A mesh drawn without skinning compiles the patch
 * away, because every replacement sits under `USE_SKINNING`. Registration
 * marks the material for a program update on its next draw.
 */
export function applyDualQuaternionSkinning(material: THREE.Material): void {
  addReadableVertexPatch(material, createDualQuaternionSkinningShaderPatch());
}
