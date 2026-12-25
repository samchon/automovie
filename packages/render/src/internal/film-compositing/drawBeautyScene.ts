import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import type * as THREE from "three";

import { SCENE_CARTOONS } from "../cartoon-drawing/SCENE_CARTOONS";
import { drawCartoonScene } from "../cartoon-drawing/drawCartoonScene";
import { readSceneLightPatterns } from "../light-kinds/readSceneLightPatterns";
import { withLightPatternStore } from "../light-kinds/withLightPatternStore";
import { drawWithMaskEdges } from "../mask-coverage/drawWithMaskEdges";
import { drawWithStrands } from "../strand-coverage/drawWithStrands";
import { drawWithSubsurface } from "../subsurface-scattering/drawWithSubsurface";
import type { IFilmHaze } from "../volumetric-lighting/IFilmHaze";
import { drawThroughMedium } from "../volumetric-lighting/drawThroughMedium";

/**
 * Draw a scene's beauty into the renderer's current target, with its bound
 * strands and masked edges blended by coverage and the light of its scattering
 * surfaces spread, or as the cartoon its style asks for. A scene under one
 * override material shows no material of its own, so no style applies to it.
 *
 * @param march Marches the scene's media over the linear light that is drawn;
 *   absent leaves the media out. A cartoon is marched as one opaque picture.
 */
export function drawBeautyScene(
  renderer: Pick<THREE.WebGLRenderer, "render">,
  scene: THREE.Scene,
  camera: THREE.Camera,
  march?: () => IFilmHaze | null,
): void {
  const cartoon: IAutoMovieRenderStyleCartoon | undefined =
    SCENE_CARTOONS.get(scene);
  if (cartoon !== undefined && scene.overrideMaterial === null) {
    drawCartoonScene(renderer as THREE.WebGLRenderer, scene, camera, cartoon);
    march?.();
    return;
  }
  withLightPatternStore(readSceneLightPatterns(scene), (): void => {
    drawWithStrands(scene, (): void =>
      drawWithMaskEdges(renderer, scene, (): void =>
        drawWithSubsurface(renderer, scene, camera, (): void => {
          if (march === undefined) renderer.render(scene, camera);
          else drawThroughMedium(renderer, scene, camera, march);
        }),
      ),
    );
  });
}
