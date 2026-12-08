import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a physical material. */
export function isMeshPhysicalMaterial(
  material: THREE.Material,
): material is THREE.MeshPhysicalMaterial {
  return material.isMeshPhysicalMaterial === true;
}
