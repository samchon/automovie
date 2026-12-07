import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a raw shader material. */
export function isRawShaderMaterial(
  material: THREE.Material,
): material is THREE.RawShaderMaterial {
  return material.isRawShaderMaterial === true;
}
