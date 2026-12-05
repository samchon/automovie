import type * as THREE from "three";
import { AutoMovieRenderMaterial } from "../../scene/AutoMovieRenderMaterial";
import { createDualQuaternionSkinningShaderPatch } from "./createDualQuaternionSkinningShaderPatch";

/**
 * Make a material draw skinned meshes with dual quaternion skinning instead
 * of Three's linear blend. A mesh drawn without skinning compiles the patch
 * away, because every replacement sits under `USE_SKINNING`. Register it
 * before the material first compiles; the composer sets no `needsUpdate`.
 */
export function applyDualQuaternionSkinning(material: THREE.Material): void {
  AutoMovieRenderMaterial.addShaderPatch(
    material,
    createDualQuaternionSkinningShaderPatch(),
  );
}
