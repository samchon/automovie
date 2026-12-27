import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import type { IDrawBeauty } from "./IDrawBeauty";
import type { IDrawBeautyProps } from "./IDrawBeautyProps";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import { drawBeautyDisplay } from "./drawBeautyDisplay";
import { drawFilmIndirectStage } from "./drawFilmIndirectStage";
import { drawFilmResponseStage } from "./drawFilmResponseStage";
import { drawPanorama } from "./drawPanorama";
import { renderWithoutBackdrop } from "./renderWithoutBackdrop";

/**
 * Draw the placed layer onto the canvas through `camera`: the accumulated
 * frame of `sampled` through the response stage alone, or one sample of the
 * subject's optics and shading at `seconds` through the response stage inside
 * the indirect stage. Without optics the scene is drawn under the renderer's
 * own curve into the display's multisampled frame, which is then copied to
 * the canvas.
 */
export function drawBeautyLayer(
  beauty: IDrawBeauty,
  props: IDrawBeautyProps,
): void {
  if (props.camera instanceof PanoramaCamera) {
    const pixels: number = props.supersample ?? 1;
    drawPanorama(
      beauty.renderer,
      props.scene.scene,
      props.camera,
      true,
      (camera: THREE.Camera, width: number, height: number): void =>
        drawBeautyLayer(beauty, {
          ...props,
          camera,
          width: width * pixels,
          height: height * pixels,
        }),
    );
    return;
  }
  const { scene, sampled }: IDrawBeautyProps = props;
  const renderer: THREE.WebGLRenderer = beauty.renderer;
  const optics: IAutoMovieFilmOptics | undefined =
    sampled ?? scene.optics?.(props.seconds);
  const response: IFilmResponseStage = beauty.response;
  function respond(): void {
    drawFilmResponseStage(response, {
      renderer,
      scene: scene.scene,
      camera: props.camera,
      optics,
      seconds: props.seconds,
      width: props.width,
      height: props.height,
      accumulated: sampled !== undefined,
      ...(props.supersample === undefined
        ? {}
        : { supersample: props.supersample }),
      ...(props.alpha === undefined ? {} : { alpha: props.alpha }),
      ...(props.uncut === undefined ? {} : { uncut: props.uncut }),
      ...(props.deep === undefined ? {} : { deep: props.deep }),
    });
  }

  // An accumulated frame was drawn sample by sample already, each inside the
  // indirect stage; a single sample measures the film's indirect shading
  // around its one draw.
  const deepOutput: boolean = props.deep === true || props.uncut === true;
  renderWithoutBackdrop(scene.scene, props.alpha, (): void => {
    if (sampled !== undefined) respond();
    else
      drawFilmIndirectStage(
        beauty.indirect,
        {
          renderer,
          scene: scene.scene,
          camera: props.camera,
          shading: scene.shading?.(props.seconds),
          optics: optics !== undefined || deepOutput,
          seconds: props.seconds,
          width: props.width,
          height: props.height,
          sample: 0,
          ...(props.supersample === undefined
            ? {}
            : { supersample: props.supersample }),
        },
        optics === undefined && !deepOutput
          ? (): void =>
              drawBeautyDisplay(
                beauty.display,
                { renderer, width: props.width, height: props.height },
                respond,
              )
          : respond,
      );
  });
}
