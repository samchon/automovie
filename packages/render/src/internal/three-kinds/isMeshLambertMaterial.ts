import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a Lambert material. */
export function isMeshLambertMaterial(
  material: THREE.Material,
): material is THREE.MeshLambertMaterial {
  return material.isMeshLambertMaterial === true;
}
