import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a skinned mesh. */
export function isSkinnedMesh(
  object: THREE.Object3D,
): object is THREE.SkinnedMesh {
  return object.isSkinnedMesh === true;
}
