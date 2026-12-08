import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a render target is a WebGL render target. */
export function isWebGLRenderTarget(
  target: THREE.RenderTarget,
): target is THREE.WebGLRenderTarget {
  return target.isWebGLRenderTarget === true;
}
