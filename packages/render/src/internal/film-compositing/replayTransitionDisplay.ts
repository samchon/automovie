import type * as THREE from "three";

import type { ITransitionDisplays } from "./ITransitionDisplays";

/**
 * Draw slot `slot`'s held bytes onto the renderer's target unchanged.
 *
 * It throws when nothing is held in the slot.
 */
export function replayTransitionDisplay(
  displays: ITransitionDisplays,
  renderer: THREE.WebGLRenderer,
  slot: number,
): void {
  const copy: THREE.FramebufferTexture | undefined = displays.copies[slot];
  if (copy === undefined)
    throw new Error(`No transition layer is held in slot ${slot}`);
  displays.material.uniforms.tSource!.value = copy;
  renderer.render(displays.frame, displays.camera);
}
