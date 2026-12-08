import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a camera or object is an orthographic camera. */
export function isOrthographicCamera(
  object: THREE.Object3D,
): object is THREE.OrthographicCamera {
  return object.isOrthographicCamera === true;
}
