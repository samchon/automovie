import * as THREE from "three";

import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { captureFramebufferRestore } from "./captureFramebufferRestore";

/**
 * Set a renderer to write values: every draw clears its target to the given
 * alpha over zero, and nothing maps the values as colours.
 *
 * @returns What puts back the framebuffer selection, the raster rectangle, the
 *   clearing and the tone mapping, each attempted when another fails.
 */
export function setPlainRendererState(
  renderer: THREE.WebGLRenderer,
  alpha: number,
): () => void {
  const restoreFramebuffer: () => void = captureFramebufferRestore(renderer);
  const autoClear: boolean = renderer.autoClear;
  const clear: THREE.Color = renderer.getClearColor(new THREE.Color());
  const clearAlpha: number = renderer.getClearAlpha();
  const toneMapping: THREE.ToneMapping = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = true;
  renderer.setClearColor(0x000000, alpha);
  return (): void =>
    restoreRenderModeState([
      (): void => {
        renderer.autoClear = autoClear;
      },
      (): void => {
        renderer.setClearColor(clear, clearAlpha);
      },
      (): void => {
        renderer.toneMapping = toneMapping;
      },
      restoreFramebuffer,
    ]);
}
