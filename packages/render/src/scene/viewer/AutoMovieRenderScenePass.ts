import type {
  AutoMovieGuidePass,
  IAutoMovieSceneEnvironment,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IFilmResponseStage } from "../../internal/film-compositing/IFilmResponseStage";
import { SCENE_PASS_STAGES } from "../../internal/film-compositing/SCENE_PASS_STAGES";
import { disposeFilmResponseStage } from "../../internal/film-compositing/disposeFilmResponseStage";
import { renderScenePass } from "../../internal/film-compositing/renderScenePass";
import type { IAutoMovieRenderScenePassRenderer } from "./IAutoMovieRenderScenePassRenderer";

/** Public operations for Auto Movie Render Scene Pass. */
export namespace AutoMovieRenderScenePass {
  /**
   * Draw a scene sample under reversible environment and material-pass owners. A
   * beauty pass of a scene carrying a medium draws it through a film's response
   * stage, kept for the renderer until `release`. Both owners are
   * restored independently, even after drawing or one restore fails. The primary
   * failure remains first rather than being replaced by a secondary restoration
   * error. Caller-owned scene and renderer are retained.
   */
  export function render(
    renderer: IAutoMovieRenderScenePassRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    environment: IAutoMovieSceneEnvironment | null | undefined,
    pass: AutoMovieGuidePass,
    delivery?: IAutoMovieSceneEnvironment["toneMapping"],
  ): void {
    renderScenePass(renderer, scene, camera, environment, pass, delivery);
  }

  /** Free the targets and programs that scenes with haze left with a renderer. */
  export function release(renderer: IAutoMovieRenderScenePassRenderer): void {
    const stage: IFilmResponseStage | undefined = SCENE_PASS_STAGES.get(renderer);
    if (stage === undefined) return;
    SCENE_PASS_STAGES.delete(renderer);
    disposeFilmResponseStage(stage);
  }
}
