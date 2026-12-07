import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a point light. */
export function isPointLight(
  object: THREE.Object3D,
): object is THREE.PointLight {
  return object.isPointLight === true;
}
