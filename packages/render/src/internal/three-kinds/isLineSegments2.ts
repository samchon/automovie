import type { LineSegments2 } from "#three-addon/lines/LineSegments2";
import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a screen-space line, one widened quad per segment. */
export function isLineSegments2(
  object: THREE.Object3D,
): object is LineSegments2 {
  return object.isLineSegments2 === true;
}
