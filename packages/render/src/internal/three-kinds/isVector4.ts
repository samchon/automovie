import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a vector is four-dimensional. */
export function isVector4(
  value: THREE.Vector3 | THREE.Vector4,
): value is THREE.Vector4 {
  return value.isVector4 === true;
}
