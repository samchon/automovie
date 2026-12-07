import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a spot light. */
export function isSpotLight(
  object: THREE.Object3D,
): object is THREE.SpotLight {
  return object.isSpotLight === true;
}
