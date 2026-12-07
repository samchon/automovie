import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a distance material. */
export function isMeshDistanceMaterial(
  material: THREE.Material,
): material is THREE.MeshDistanceMaterial {
  return material.isMeshDistanceMaterial === true;
}
