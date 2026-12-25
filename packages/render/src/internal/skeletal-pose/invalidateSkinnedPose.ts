import type * as THREE from "three";

import { prepareSkinInvalidation } from "./prepareSkinInvalidation";

/**
 * Invalidate deformation and bounds after changing posed meshes.
 *
 * Call after edits to bones, morph weights or skin geometry. Clear bounds
 * on foreign Three.js skins for recomputation on their next read.
 */
export function invalidateSkinnedPose(root: THREE.Object3D): void {
  prepareSkinInvalidation(root)();
}
