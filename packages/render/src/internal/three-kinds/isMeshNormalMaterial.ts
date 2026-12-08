import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a normal material. */
export function isMeshNormalMaterial(
  material: THREE.Material,
): material is THREE.MeshNormalMaterial {
  return material.isMeshNormalMaterial === true;
}
