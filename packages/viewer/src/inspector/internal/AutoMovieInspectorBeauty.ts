import {
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";
import type * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../IAutoMovieViewerInspectorSceneHost";

/*
 * The inspector's beauty picture: a subject's optics and indirect shading
 * through the stages the draw page delivers one sample with.
 *
 * `draw` runs `AutoMovieRenderFilmResponseStage` inside `AutoMovieRenderFilmIndirectStage`,
 * which admits the subject's `shading` at the second against its optics, bakes
 * probes when their revision changed and measures the occlusion of indirect
 * light for the drawn camera first, so a shaded subject's paused frame shows
 * what a delivered single-sample frame of that second shows. Without optics the
 * response stage draws the scene straight to the canvas under the renderer's
 * own curve, as the page always did. A shutter or lens is drawn as its one
 * sample: the interactive page does not accumulate sub-frame samples. Both
 * stages allocate nothing for a subject that never asks for them, and `dispose`
 * releases them.
 */
export class AutoMovieInspectorBeauty {
  /*
   * The stage giving a subject's optics their response.
   */
  private readonly response_: AutoMovieRenderFilmResponseStage =
    new AutoMovieRenderFilmResponseStage();

  /*
   * The stage measuring a subject's indirect shading around the draw.
   */
  private readonly indirect_: AutoMovieRenderFilmIndirectStage =
    new AutoMovieRenderFilmIndirectStage();

  /*
   * Draw the placed subject's beauty picture at `seconds` onto the canvas.
   */
  public draw(props: AutoMovieInspectorBeauty.IDrawProps): void {
    const { renderer, instance, camera, seconds, width, height }: typeof props =
      props;
    const optics:
      | ReturnType<NonNullable<IAutoMovieRenderDrawScene["optics"]>>
      | undefined = instance.optics?.(seconds);
    this.indirect_.draw(
      {
        renderer,
        scene: instance.scene,
        camera,
        shading: instance.shading?.(seconds),
        optics: optics !== undefined,
        seconds,
        width,
        height,
        sample: 0,
      },
      (): void =>
        this.response_.draw({
          renderer,
          scene: instance.scene,
          camera,
          optics,
          seconds,
          width,
          height,
        }),
    );
  }

  /*
   * Release both stages.
   */
  public dispose(): void {
    this.response_.dispose();
    this.indirect_.dispose();
  }
}

/** Named shapes of `AutoMovieInspectorBeauty`. */
export namespace AutoMovieInspectorBeauty {
  /** The `props` argument of `AutoMovieInspectorBeauty.draw`. */
  export interface IDrawProps {
    /*
     * The inspector's renderer.
     */
    renderer: IAutoMovieViewerInspectorSceneHost.IRenderer;

    /*
     * The created subject, placed at `seconds`.
     */
    instance: IAutoMovieRenderDrawScene;

    /*
     * The camera drawn through.
     */
    camera: THREE.Camera;

    /*
     * The drawn second.
     */
    seconds: number;

    /*
     * Drawn raster width in device pixels.
     */
    width: number;

    /*
     * Drawn raster height in device pixels.
     */
    height: number;
  }
}
