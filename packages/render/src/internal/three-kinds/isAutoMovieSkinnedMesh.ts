import type * as THREE from "three";
import type { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is this package's skinned mesh. */
export function isAutoMovieSkinnedMesh(
  object: THREE.Object3D,
): object is PosedSkinnedMesh {
  return object.isAutoMovieSkinnedMesh === true;
}
