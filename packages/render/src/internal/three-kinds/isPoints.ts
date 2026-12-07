import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a point cloud. */
export function isPoints(object: THREE.Object3D): object is THREE.Points {
  return object.isPoints === true;
}
