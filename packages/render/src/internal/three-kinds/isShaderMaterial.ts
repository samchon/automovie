import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a material is a shader material, raw shaders included. */
export function isShaderMaterial(
  material: THREE.Material,
): material is THREE.ShaderMaterial {
  return material.isShaderMaterial === true;
}
