import * as THREE from "three";
import { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";

/**
 * Invalidate deformation and bounds after changing posed meshes.
 *
 * Call after edits to bones, morph weights or skin geometry. Clear bounds
 * on foreign Three.js skins for recomputation on their next read.
 */
export function invalidateSkinnedPose(root: THREE.Object3D): void {
  root.traverse((object: THREE.Object3D): void => {
    if (AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(object))
      object.invalidatePose();
    else if (AutoMovieRenderThreeKind.isSkinnedMesh(object))
      AutoMovieRenderSkinnedMesh.clearBounds(object);
  });
}
