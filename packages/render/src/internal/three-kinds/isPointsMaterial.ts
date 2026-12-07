import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a points material. */
export function isPointsMaterial(
  material: THREE.Material,
): material is THREE.PointsMaterial {
  return material.isPointsMaterial === true;
}
