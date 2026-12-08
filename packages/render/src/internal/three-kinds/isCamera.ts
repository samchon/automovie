import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a camera. */
export function isCamera(object: THREE.Object3D): object is THREE.Camera {
  return object.isCamera === true;
}
