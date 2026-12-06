import type * as THREE from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";

/**
 * Invalidate deformation and bounds after changing posed meshes.
 *
 * Call after edits to bones, morph weights or skin geometry. Clear bounds
 * on foreign Three.js skins for recomputation on their next read.
 */
export function invalidateSkinnedPose(root: THREE.Object3D): void {
  root.traverse((object: THREE.Object3D): void => {
    if (isAutoMovieSkinnedMesh(object))
      object.invalidatePose();
    else if (isSkinnedMesh(object))
      PosedSkinnedMesh.clearBounds(object);
  });
}
