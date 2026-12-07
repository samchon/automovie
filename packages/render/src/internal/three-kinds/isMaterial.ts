import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/**
 * Whether a mesh's material slot holds one material rather than a list: a
 * single material is the only value its one-element flattening starts with.
 */
export function isMaterial(
  value: THREE.Material | readonly THREE.Material[],
): value is THREE.Material {
  return [value].flat()[0] === value;
}
