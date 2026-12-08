import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a light. */
export function isLight(object: THREE.Object3D): object is THREE.Light {
  return object.isLight === true;
}
