import type * as THREE from "three";

import { copyDisplayToTexture } from "./copyDisplayToTexture";

/**
 * Copy what a source callback drew into `texture`, refusing a callback that
 * left a render target selected instead of the default framebuffer.
 */
export function captureDisplaySource(
  renderer: Pick<
    THREE.WebGLRenderer,
    | "getRenderTarget"
    | "resetState"
    | "setRenderTarget"
    | "copyFramebufferToTexture"
  >,
  texture: THREE.FramebufferTexture,
): void {
  if (renderer.getRenderTarget() !== null)
    throw new Error(
      "A display source callback must leave the default framebuffer selected.",
    );
  copyDisplayToTexture(renderer, texture);
}
