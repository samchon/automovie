import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a texture is made of a cube's six faces. */
export function isCubeTexture(
  texture: THREE.Texture,
): texture is THREE.CubeTexture<unknown> {
  return texture.isCubeTexture === true;
}
