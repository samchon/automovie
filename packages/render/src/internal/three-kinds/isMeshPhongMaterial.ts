import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a Phong material. */
export function isMeshPhongMaterial(
  material: THREE.Material,
): material is THREE.MeshPhongMaterial {
  return material.isMeshPhongMaterial === true;
}
