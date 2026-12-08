import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a line, segments and loops included. */
export function isLine(object: THREE.Object3D): object is THREE.Line {
  return object.isLine === true;
}
