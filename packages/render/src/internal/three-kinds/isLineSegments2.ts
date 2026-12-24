import type * as THREE from "three";
import type { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a screen-space line, one widened quad per segment. */
export function isLineSegments2(
  object: THREE.Object3D,
): object is LineSegments2 {
  return object.isLineSegments2 === true;
}
