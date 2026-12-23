import type * as THREE from "three";

import { drawWithStrands } from "../strand-coverage/drawWithStrands";
import { drawWithSubsurface } from "../subsurface-scattering/drawWithSubsurface";

/**
 * Draw a scene's beauty into the renderer's current target, with its bound
 * strands blended by coverage and the light of its scattering surfaces spread.
 */
export function drawBeautyScene(
  renderer: Pick<THREE.WebGLRenderer, "render">,
  scene: THREE.Scene,
  camera: THREE.Camera,
): void {
  drawWithStrands(scene, (): void =>
    drawWithSubsurface(renderer, scene, camera, (): void =>
      renderer.render(scene, camera),
    ),
  );
}
