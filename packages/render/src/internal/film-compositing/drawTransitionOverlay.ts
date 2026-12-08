import type * as THREE from "three";

import type { ITransitionDisplays } from "./ITransitionDisplays";

/**
 * Draw `overlay` onto the canvas through `camera` over what the canvas holds,
 * without clearing it; the renderer's clear policy and target are restored.
 * An empty overlay draws nothing.
 */
export function drawTransitionOverlay(
  displays: ITransitionDisplays,
  renderer: THREE.WebGLRenderer,
  camera: THREE.Camera,
): void {
  if (displays.overlay.children.length === 0) return;
  const target: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const autoClear: boolean = renderer.autoClear;
  renderer.setRenderTarget(null);
  renderer.autoClear = false;
  try {
    renderer.render(displays.overlay, camera);
  } finally {
    renderer.autoClear = autoClear;
    renderer.setRenderTarget(target);
  }
}
