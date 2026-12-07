import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a texture holds raw data. */
export function isDataTexture(
  texture: THREE.Texture,
): texture is THREE.DataTexture {
  return texture.isDataTexture === true;
}
