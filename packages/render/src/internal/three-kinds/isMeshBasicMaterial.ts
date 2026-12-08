import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a basic material. */
export function isMeshBasicMaterial(
  material: THREE.Material,
): material is THREE.MeshBasicMaterial {
  return material.isMeshBasicMaterial === true;
}
