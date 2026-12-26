import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { readSceneMedia } from "../volumetric-lighting/readSceneMedia";
import type { IDrawBeauty } from "./IDrawBeauty";
import type { IDrawBeautyPlateProps } from "./IDrawBeautyPlateProps";
import { drawFilmResponseStage } from "./drawFilmResponseStage";
import { drawPanorama } from "./drawPanorama";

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
  if (props.camera instanceof PanoramaCamera) {
    const pixels: number = props.supersample ?? 1;
    drawPanorama(
      beauty.renderer,
      props.scene.scene,
      props.camera,
      true,
      (camera: THREE.Camera, width: number, height: number): void =>
        drawBeautyPlate(beauty, {
          ...props,
          camera,
          width: width * pixels,
          height: height * pixels,
        }),
    );
    return;
  }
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
