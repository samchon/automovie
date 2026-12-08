import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a texture is a framebuffer copy. */
export function isFramebufferTexture(
  texture: THREE.Texture,
): texture is THREE.FramebufferTexture {
  return texture.isFramebufferTexture === true;
}
