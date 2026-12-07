import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a toon material. */
export function isMeshToonMaterial(
  material: THREE.Material,
): material is THREE.MeshToonMaterial {
  return material.isMeshToonMaterial === true;
}
