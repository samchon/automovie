import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a mesh, skinned and instanced meshes included. */
export function isMesh(object: THREE.Object3D): object is THREE.Mesh {
  return object.isMesh === true;
}
