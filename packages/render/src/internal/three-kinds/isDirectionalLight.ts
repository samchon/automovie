import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a directional light. */
export function isDirectionalLight(
  object: THREE.Object3D,
): object is THREE.DirectionalLight {
  return object.isDirectionalLight === true;
}
