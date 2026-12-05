import type * as THREE from "three";
import type { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is this package's skinned mesh. */
export function isAutoMovieSkinnedMesh(
  object: THREE.Object3D,
): object is AutoMovieRenderSkinnedMesh {
  return object.isAutoMovieSkinnedMesh === true;
}
