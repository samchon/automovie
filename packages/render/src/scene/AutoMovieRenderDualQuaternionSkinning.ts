import type * as THREE from "three";

import { applyDualQuaternionSkinning as applyDualQuaternionSkinningImplementation } from "./dualQuaternionSkinning/internal/applyDualQuaternionSkinning";
import { dualQuaternionSkinningOf as dualQuaternionSkinningOfImplementation } from "./dualQuaternionSkinning/internal/dualQuaternionSkinningOf";

/** Public operations for Auto Movie Render Dual Quaternion Skinning. */
export namespace AutoMovieRenderDualQuaternionSkinning {
  /**
   * Make a material draw skinned meshes with dual quaternion skinning instead
   * of Three's linear blend. A mesh drawn without skinning compiles the patch
   * away, because every replacement sits under `USE_SKINNING`. Register it
   * before the material first compiles; the composer sets no `needsUpdate`.
   */
  export function apply(material: THREE.Material): void {
    applyDualQuaternionSkinningImplementation(material);
  }

  /**
   * Whether `buildModel` bound this mesh with a dual-quaternion skin, so a pass
   * that swaps its material must patch the replacement the same way or draw the
   * skin linearly blended. The flag is an internal typed handoff from the
   * builder; a foreign userData value is not admitted by this lookup.
   */
  export function of(object: THREE.Object3D): boolean {
    return dualQuaternionSkinningOfImplementation(object);
  }
}
