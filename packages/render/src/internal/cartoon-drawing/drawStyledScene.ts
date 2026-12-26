import type * as THREE from "three";

import { DIRECT_FAULTS } from "../draw-faults/DIRECT_FAULTS";
import { drawBeautyScene } from "../film-compositing/drawBeautyScene";
import { drawWithStrands } from "../strand-coverage/drawWithStrands";
import { SCENE_CARTOONS } from "./SCENE_CARTOONS";
import { disposeCartoonStage } from "./disposeCartoonStage";

/** Use the bound style for a native view without taking over the host's lighting policy. */
export function drawStyledScene(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
): void {
  if (SCENE_CARTOONS.has(scene) && scene.overrideMaterial === null)
    drawBeautyScene(renderer, scene, camera);
  else {
    DIRECT_FAULTS.delete(camera);
    disposeCartoonStage(renderer);
    drawWithStrands(scene, (): void => renderer.render(scene, camera));
  }
}
