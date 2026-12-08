import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a scene background is a colour rather than a texture. */
export function isColor(
  value: THREE.Color | THREE.Texture,
): value is THREE.Color {
  return value.isColor === true;
}
