import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a standard (or physical) material. */
export function isMeshStandardMaterial(
  material: THREE.Material,
): material is THREE.MeshStandardMaterial {
  return material.isMeshStandardMaterial === true;
}
