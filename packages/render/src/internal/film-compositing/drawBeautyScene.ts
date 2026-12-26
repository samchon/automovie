import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import type * as THREE from "three";

import { SCENE_CARTOONS } from "../cartoon-drawing/SCENE_CARTOONS";
import { disposeCartoonStage } from "../cartoon-drawing/disposeCartoonStage";
import { drawCartoonScene } from "../cartoon-drawing/drawCartoonScene";
import { DIRECT_FAULTS } from "../draw-faults/DIRECT_FAULTS";
import { withSceneLightPatterns } from "../light-kinds/withSceneLightPatterns";
import { drawWithMaskEdges } from "../mask-coverage/drawWithMaskEdges";
import { drawWithRepeats } from "../repeat-batching/drawWithRepeats";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import { drawWithStrands } from "../strand-coverage/drawWithStrands";
import { drawWithSubsurface } from "../subsurface-scattering/drawWithSubsurface";
import type { IFilmHaze } from "../volumetric-lighting/IFilmHaze";
import { drawThroughMedium } from "../volumetric-lighting/drawThroughMedium";

/**
 * Draw a scene's beauty into the renderer's current target, with its bound
 * strands and masked edges blended by coverage, the light of its scattering
 * surfaces spread and its repeated meshes drawn as instances, or as the cartoon its style asks for. A scene under one
 * override material shows no material of its own, so no style applies to it.
 *
 * @param march Marches the scene's media over the linear light that is drawn;
 *   absent leaves the media out. A cartoon is marched as one opaque picture.
 * @param listed The visible objects of the scene, where the caller lists them.
 */
export function drawBeautyScene(
  renderer: Pick<THREE.WebGLRenderer, "render">,
  scene: THREE.Scene,
  camera: THREE.Camera,
  march?: (shown?: readonly THREE.Object3D[]) => IFilmHaze | null,
  listed?: readonly THREE.Object3D[],
): void {
  DIRECT_FAULTS.delete(camera);
  withSceneLightPatterns(scene, (): void => {
    const cartoon: IAutoMovieRenderStyleCartoon | undefined =
      SCENE_CARTOONS.get(scene);
    if (cartoon !== undefined && scene.overrideMaterial === null) {
      drawCartoonScene(renderer as THREE.WebGLRenderer, scene, camera, cartoon);
      march?.(listed);
      return;
    }
    if (cartoon === undefined)
      disposeCartoonStage(renderer as THREE.WebGLRenderer);
    // The meshes that an instance stands for and the instances themselves are
    // opaque, without spread light, so the later stages need no other list.
    const shown: readonly THREE.Object3D[] = listed ?? listShownObjects(scene);
    drawWithStrands(
      scene,
      (): void =>
        drawWithRepeats(
          renderer,
          scene,
          (): void =>
            drawWithMaskEdges(
              renderer,
              scene,
              (): void =>
                drawWithSubsurface(
                  renderer,
                  scene,
                  camera,
                  (): void => {
                    if (march === undefined) renderer.render(scene, camera);
                    else drawThroughMedium(renderer, scene, camera, march, shown);
                  },
                  shown,
                ),
              shown,
            ),
          shown,
        ),
      shown,
    );
  });
}
