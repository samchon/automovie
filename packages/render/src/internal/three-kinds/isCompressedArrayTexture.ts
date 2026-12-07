import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a texture is a layered block-compressed texture. */
export function isCompressedArrayTexture(
  texture: THREE.Texture,
): texture is THREE.CompressedArrayTexture {
  return texture.isCompressedArrayTexture === true;
}
