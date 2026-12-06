import * as THREE from "three";

import { copyDisplayToTexture } from "./copyDisplayToTexture";
import type { ITransitionDisplays } from "./ITransitionDisplays";

/**
 * Copy the canvas picture the last draw left into `slot`.
 *
 * The slot's copy is made at the drawing buffer's size on its first hold and
 * remade when that size changes.
 */
export function holdTransitionDisplay(
  displays: ITransitionDisplays,
  renderer: THREE.WebGLRenderer,
  slot: number,
): void {
  const size: THREE.Vector2 = renderer.getDrawingBufferSize(
    new THREE.Vector2(),
  );
  let copy: THREE.FramebufferTexture | undefined = displays.copies[slot];
  if (
    copy === undefined ||
    copy.image.width !== size.x ||
    copy.image.height !== size.y
  ) {
    copy?.dispose();
    copy = new THREE.FramebufferTexture(size.x, size.y);
    displays.copies[slot] = copy;
  }

  copyDisplayToTexture(renderer, copy);
}
