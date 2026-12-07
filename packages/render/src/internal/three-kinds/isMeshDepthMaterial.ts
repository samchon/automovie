import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a depth material. */
export function isMeshDepthMaterial(
  material: THREE.Material,
): material is THREE.MeshDepthMaterial {
  return material.isMeshDepthMaterial === true;
}
