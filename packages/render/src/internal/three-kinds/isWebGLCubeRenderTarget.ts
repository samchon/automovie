import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a render target is a cube target: its texture is a cube texture. */
export function isWebGLCubeRenderTarget(
  target: THREE.RenderTarget,
): target is THREE.WebGLCubeRenderTarget {
  return target.texture.isCubeTexture === true;
}
