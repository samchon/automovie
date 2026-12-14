import type * as THREE from "three";

/**
 * Whether `buildModel` bound this mesh with eight skin influences per vertex
 * (`skinIndex1` / `skinWeight1`), so a pass that swaps its material must patch
 * the replacement the same way.
 */
export function readEightSlotSkinning(object: THREE.Object3D): boolean {
  return object.userData.automovieEightSlotSkinning === true;
}
