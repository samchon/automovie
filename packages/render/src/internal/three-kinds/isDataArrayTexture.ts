import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a texture is a layered raw-data texture. */
export function isDataArrayTexture(
  texture: THREE.Texture,
): texture is THREE.DataArrayTexture {
  return texture.isDataArrayTexture === true;
}
