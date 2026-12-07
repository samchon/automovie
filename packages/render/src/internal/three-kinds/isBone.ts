import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a skeleton bone. */
export function isBone(object: THREE.Object3D): object is THREE.Bone {
  return object.isBone === true;
}
