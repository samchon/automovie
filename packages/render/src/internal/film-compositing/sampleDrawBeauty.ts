import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readCameraLens } from "../camera-inspection/readCameraLens";
import { withDetailTiers } from "../model-lod/withDetailTiers";
import type { IDrawBeauty } from "./IDrawBeauty";
import type { IDrawBeautyAroundSample } from "./IDrawBeautyAroundSample";
import type { IDrawBeautyLayer } from "./IDrawBeautyLayer";
import { accumulateFilmSamples } from "./accumulateFilmSamples";
import { admitSampleDrawCamera } from "./admitSampleDrawCamera";
import { drawFilmIndirectStage } from "./drawFilmIndirectStage";
import { renderWithoutBackdrop } from "./renderWithoutBackdrop";

/**
 * Place a layer at `seconds` and accumulate its shutter and lens samples when
 * its optics there have `samples`, each inside the indirect stage and with the
 * detail tiers certified for that sample's camera; returns those optics, or undefined for a layer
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
  if (optics?.samples === undefined) {
    admitSampleDrawCamera(scene.camera, false);
    return undefined;
  }
  if (!admitSampleDrawCamera(scene.camera, true)) return undefined;
  const renderer: THREE.WebGLRenderer = beauty.renderer;
  const lens: AutoMovieRenderInspectionCamera.ILens = readCameraLens(
    scene.camera,
  );
  const { taken }: IDrawBeautyLayer = props;
  await accumulateFilmSamples({
    stage: taken === undefined
      ? beauty.accumulation
      : {
          accumulate: (sample): void => {
            beauty.accumulation.accumulate(sample);
            taken(sample.index + 1, sample.count);
          },
        },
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
          (): void =>
            withDetailTiers(
              {
                scene: scene.scene,
                camera: sample.camera,
                viewport: { width: props.width, height: props.height },
                pass: "beauty",
                shadowsActive: renderer.shadowMap.enabled,
                panorama: false,
              },
              draw,
            ),
        ),
      ),
  });
  return optics;
}
