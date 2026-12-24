import type { IAutoMovieFilmOptics } from "@automovie/interface";

import { readSceneMedia } from "../volumetric-lighting/readSceneMedia";
import type { IDrawBeauty } from "./IDrawBeauty";
import type { IDrawBeautyPlateProps } from "./IDrawBeautyPlateProps";
import { drawFilmResponseStage } from "./drawFilmResponseStage";

/**
 * Draw the `graphics` plate of the placed scene onto the canvas: with optics or
 * haze through the response stage, alpha kept as the graphics' coverage; without
 * either straight to the canvas.
 *
 * The plate is one sample without the film's indirect shading: a probe bake in
 * the plate would read the pass's colourless holdout materials into probes the
 * beauty pass reuses.
 */
export function drawBeautyPlate(
  beauty: IDrawBeauty,
  props: IDrawBeautyPlateProps,
): void {
  const optics: IAutoMovieFilmOptics | undefined = props.scene.optics?.(
    props.seconds,
  );
  if (optics === undefined && readSceneMedia(props.scene.scene).length === 0) {
    beauty.renderer.render(props.scene.scene, props.camera);
    return;
  }
  drawFilmResponseStage(beauty.response, {
    renderer: beauty.renderer,
    scene: props.scene.scene,
    camera: props.camera,
    optics,
    seconds: props.seconds,
    width: props.width,
    height: props.height,
    alpha: "coverage",
    ...(props.supersample === undefined
      ? {}
      : { supersample: props.supersample }),
  });
}
