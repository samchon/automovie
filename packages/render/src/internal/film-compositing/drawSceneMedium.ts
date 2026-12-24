import * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IAutoMovieRenderScenePassRenderer } from "../../scene/viewer/IAutoMovieRenderScenePassRenderer";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import { SCENE_PASS_STAGES } from "./SCENE_PASS_STAGES";
import { createFilmResponseStage } from "./createFilmResponseStage";
import { drawFilmResponseStage } from "./drawFilmResponseStage";

/**
 * Draw a scene with haze into the renderer's current viewport, with the curve
 * and exposure the renderer is set to.
 */
export function drawSceneMedium(
  renderer: IAutoMovieRenderScenePassRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
): void {
  const stage: IFilmResponseStage = SCENE_PASS_STAGES.get(renderer) ??
    createFilmResponseStage();
  SCENE_PASS_STAGES.set(renderer, stage);
  const viewport: THREE.Vector4 = renderer.getCurrentViewport(
    new THREE.Vector4(),
  );
  drawFilmResponseStage(stage, {
    renderer: renderer as IAutoMovieRenderScenePassRenderer & IAutoMovieRenderFilmResponseRenderer,
    scene,
    camera,
    optics: undefined,
    seconds: 0,
    width: viewport.z,
    height: viewport.w,
  });
}
