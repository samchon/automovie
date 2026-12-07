import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";
import type { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";

/** Whether an object is this package's skinned mesh. */
export function isAutoMovieSkinnedMesh(
  object: THREE.Object3D,
): object is PosedSkinnedMesh {
  return object.isAutoMovieSkinnedMesh === true;
}
