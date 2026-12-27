import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readCameraLens } from "../camera-inspection/readCameraLens";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import type { IDrawBeauty } from "./IDrawBeauty";
import type { IDrawBeautyAroundSample } from "./IDrawBeautyAroundSample";
import type { IDrawBeautyLayer } from "./IDrawBeautyLayer";
import { accumulateFilmSamples } from "./accumulateFilmSamples";
import { drawFilmIndirectStage } from "./drawFilmIndirectStage";
import { renderWithoutBackdrop } from "./renderWithoutBackdrop";

/**
 * Place a layer at `seconds` and accumulate its shutter and lens samples when
 * its optics there have `samples`, each inside the indirect stage for that
 * sample's camera; returns those optics, or undefined for a layer
 * {@link drawBeautyLayer} draws as one sample, as it draws a panorama, whose camera
 * then has the fault `panorama-one-sample`. The scene is placed at
 * `seconds` again after the last sample.
 */
export async function sampleDrawBeauty(
  beauty: IDrawBeauty,
  props: IDrawBeautyLayer,
): Promise<IAutoMovieFilmOptics | undefined> {
  const { scene, seconds }: IDrawBeautyLayer = props;
  await props.seek(seconds);
  const optics: IAutoMovieFilmOptics | undefined = scene.optics?.(seconds);
  clearDrawFaults(scene.camera, PANORAMA);
  if (optics?.samples === undefined) return undefined;
  if (scene.camera instanceof PanoramaCamera) {
    setDrawFault(scene.camera, {
      code: PANORAMA,
      message: "The panorama is drawn at one instant and in focus everywhere, because its six views are not sampled over a shutter or a lens.",
      category: "warning",
    });
    return undefined;
  }
  const renderer: THREE.WebGLRenderer = beauty.renderer;
  const lens: AutoMovieRenderInspectionCamera.ILens = readCameraLens(
    scene.camera,
  );
  await accumulateFilmSamples({
    stage: beauty.accumulation,
    renderer,
    scene: scene.scene,
    optics,
    seconds,
    fps: scene.fps,
    fovY: lens.type === "perspective" ? lens.fovDeg : null,
    width: props.width,
    height: props.height,
    seek: props.seek,
    camera: props.camera,
    scratch: beauty.lens,
    ...(props.alpha === undefined ? {} : { alpha: props.alpha }),
    around: (sample: IDrawBeautyAroundSample, draw: () => void): void =>
      renderWithoutBackdrop(scene.scene, props.alpha, (): void =>
        drawFilmIndirectStage(
          beauty.indirect,
          {
            renderer,
            scene: scene.scene,
            camera: sample.camera,
            shading: scene.shading?.(sample.seconds),
            optics: true,
            seconds: sample.seconds,
            width: props.width,
            height: props.height,
            sample: sample.index,
            samples: sample.count,
            ...(props.supersample === undefined
              ? {}
              : { supersample: props.supersample }),
          },
          draw,
        ),
      ),
  });
  return optics;
}

/** The code of the fault of a panorama that asks for samples. */
const PANORAMA: string = "panorama-one-sample";
