import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a texture is a volume raw-data texture. */
export function isData3DTexture(
  texture: THREE.Texture,
): texture is THREE.Data3DTexture {
  return texture.isData3DTexture === true;
}
