import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import type * as THREE from "three";

import type { IFilmResponseStage } from "../../internal/film-compositing/IFilmResponseStage";
import { SCENE_PASS_STAGES } from "../../internal/film-compositing/SCENE_PASS_STAGES";
import { disposeFilmResponseStage } from "../../internal/film-compositing/disposeFilmResponseStage";
import { renderScenePass } from "../../internal/film-compositing/renderScenePass";
import type { IAutoMovieRenderPass } from "./IAutoMovieRenderPass";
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
   *
   * @param pass Id of the pass.
   * @param delivery The curve of a lit pass whose scene declares none.
   * @param passes Passes to choose from beside the built-in ones.
   */
  export function render(
    renderer: IAutoMovieRenderScenePassRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    environment: IAutoMovieSceneEnvironment | null | undefined,
    pass: string,
    delivery?: IAutoMovieSceneEnvironment["toneMapping"],
    passes?: readonly IAutoMovieRenderPass[],
  ): void {
    renderScenePass(
      renderer,
      scene,
      camera,
      environment,
      pass,
      delivery,
      passes,
    );
  }

  /** Free the targets and programs that scenes with haze left with a renderer. */
  export function release(renderer: IAutoMovieRenderScenePassRenderer): void {
    const stage: IFilmResponseStage | undefined = SCENE_PASS_STAGES.get(
      renderer,
    );
    if (stage === undefined) return;
    SCENE_PASS_STAGES.delete(renderer);
    disposeFilmResponseStage(stage);
  }
}
