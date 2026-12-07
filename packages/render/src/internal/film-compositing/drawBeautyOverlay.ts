import type * as THREE from "three";

import type { IDrawBeauty } from "./IDrawBeauty";
import { drawTransitionOverlay } from "./drawTransitionOverlay";

/** Draw the held displays' overlay over the canvas through `camera`, without clearing. */
export function drawBeautyOverlay(
  beauty: IDrawBeauty,
  camera: THREE.Camera,
): void {
  drawTransitionOverlay(beauty.displays, beauty.renderer, camera);
}
