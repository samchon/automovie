import type * as THREE from "three";

/**
 * Copy the canvas's display bytes into `texture`.
 *
 * The copy API operates on the active native texture unit. In Three r186, a
 * cached unit-zero binding can leave a different unit active after target
 * allocation. Reset through the public context-sharing boundary before the
 * copy; selecting the canvas again reapplies its declared viewport and
 * scissor. No SDK methods, private cache entries or native bindings are
 * replaced.
 */
export function copyDisplayToTexture(
  renderer: Pick<
    THREE.WebGLRenderer,
    "resetState" | "setRenderTarget" | "copyFramebufferToTexture"
  >,
  texture: THREE.FramebufferTexture,
): void {
  renderer.resetState();
  renderer.setRenderTarget(null);
  renderer.copyFramebufferToTexture(texture);
}
