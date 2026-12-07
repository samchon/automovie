import type * as THREE from "three";

import { drawTransitionOverlay } from "./drawTransitionOverlay";
import type { IDrawBeauty } from "./IDrawBeauty";

/** Draw the held displays' overlay over the canvas through `camera`, without clearing. */
export function drawBeautyOverlay(
  beauty: IDrawBeauty,
  camera: THREE.Camera,
): void {
  drawTransitionOverlay(beauty.displays, beauty.renderer, camera);
}
