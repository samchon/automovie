import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a rectangular area light. */
export function isRectAreaLight(
  object: THREE.Object3D,
): object is THREE.RectAreaLight {
  return object.isRectAreaLight === true;
}
