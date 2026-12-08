import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a batched mesh. */
export function isBatchedMesh(
  object: THREE.Object3D,
): object is THREE.BatchedMesh {
  return object.isBatchedMesh === true;
}
