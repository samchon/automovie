import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a texture is a depth texture. */
export function isDepthTexture(
  texture: THREE.Texture,
): texture is THREE.DepthTexture {
  return texture.isDepthTexture === true;
}
