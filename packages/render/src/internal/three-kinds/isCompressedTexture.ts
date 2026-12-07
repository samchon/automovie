import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a texture is block-compressed. */
export function isCompressedTexture(
  texture: THREE.Texture,
): texture is THREE.CompressedTexture {
  return texture.isCompressedTexture === true;
}
