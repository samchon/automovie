import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a camera or object is a perspective camera. */
export function isPerspectiveCamera(
  object: THREE.Object3D,
): object is THREE.PerspectiveCamera {
  return object.isPerspectiveCamera === true;
}
