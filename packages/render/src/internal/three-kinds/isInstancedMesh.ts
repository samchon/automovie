import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is an instanced mesh. */
export function isInstancedMesh(
  object: THREE.Object3D,
): object is THREE.InstancedMesh {
  return object.isInstancedMesh === true;
}
