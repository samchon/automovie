import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import type * as THREE from "three";

import { SCENE_CARTOONS } from "../cartoon-drawing/SCENE_CARTOONS";
import { drawCartoonScene } from "../cartoon-drawing/drawCartoonScene";
import { drawWithMaskEdges } from "../mask-coverage/drawWithMaskEdges";
import { drawWithStrands } from "../strand-coverage/drawWithStrands";
import { drawWithSubsurface } from "../subsurface-scattering/drawWithSubsurface";

/**
 * Draw a scene's beauty into the renderer's current target, with its bound
 * strands and masked edges blended by coverage and the light of its scattering
 * surfaces spread, or as the cartoon its style asks for. A scene under one
 * override material shows no material of its own, so no style applies to it.
 */
export function drawBeautyScene(
  renderer: Pick<THREE.WebGLRenderer, "render">,
  scene: THREE.Scene,
  camera: THREE.Camera,
): void {
  const cartoon: IAutoMovieRenderStyleCartoon | undefined =
    SCENE_CARTOONS.get(scene);
  if (cartoon !== undefined && scene.overrideMaterial === null) {
    drawCartoonScene(renderer as THREE.WebGLRenderer, scene, camera, cartoon);
    return;
  }
  drawWithStrands(scene, (): void =>
    drawWithMaskEdges(renderer, scene, (): void =>
      drawWithSubsurface(renderer, scene, camera, (): void =>
        renderer.render(scene, camera),
      ),
    ),
  );
}
