import { AutoMovieGeometryFilmPassOperations } from "@automovie/geometry";
import type { IAutoMovieFilmOptics } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderFilmResponseStage } from "../../scene/lighting/AutoMovieRenderFilmResponseStage";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import type { IFilmHaze } from "../volumetric-lighting/IFilmHaze";
import { applyFilmMediumPass } from "../volumetric-lighting/applyFilmMediumPass";
import { readSceneMedia } from "../volumetric-lighting/readSceneMedia";
import type { IFilmOverlays } from "./IFilmOverlays";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmResponseStagePrior } from "./IFilmResponseStagePrior";
import type { IFilmTargets } from "./IFilmTargets";
import { collectFilmOverlays } from "./collectFilmOverlays";
import { drawBeautyScene } from "./drawBeautyScene";
import { drawFilmGlare } from "./drawFilmGlare";
import { freeFilmOverlayLayer } from "./freeFilmOverlayLayer";
import { nameWhiteBalance } from "./nameWhiteBalance";
import { prepareFilmResponseTargets } from "./prepareFilmResponseTargets";
import { readRendererOptics } from "./readRendererOptics";
import { restoreFilmResponse } from "./restoreFilmResponse";
import { withFrozenSceneMatrices } from "./withFrozenSceneMatrices";

/**
 * Draw `scene` through `camera` into the renderer's current target at `width`
 * by `height` pixels, with the response of `optics`, or plainly when it is
 * absent.
 *
 * With optics it renders the linear light without the display overlays,
 * marches the medium, blurs the glare, draws the final response into the
 * host's target and the overlays over it; the renderer's target, curve,
 * exposure, clear policy and shadow-map updates, the scene's background and
 * every layer mask it changes are restored before it returns or throws.
 * Without optics a scene carrying a medium goes the same way, with the curve and
 * exposure the renderer is set to.
 *
 * The stage walks the placed scene for overlays and matrices. The response
 * takes one full raster pass and, for glare, one downsample per level and
 * the planned separable passes per kernel at its level. A completed shutter
 * sum replaces the geometry draw. No layer or kernel is dropped to fit a
 * budget. A draw failure propagates after the restoration attempts.
 */
export function drawFilmResponseStage(
  stage: IFilmResponseStage,
  props: AutoMovieRenderFilmResponseStage.IDrawProps,
): void {
  const { renderer, scene, camera }: typeof props = props;
  const plain: boolean = props.optics === undefined;
  const uncut: boolean = props.uncut === true;
  const deep: boolean = props.deep === true || uncut;
  if (plain && !deep && readSceneMedia(scene).length === 0) {
    drawBeautyScene(renderer, scene, camera);
    return;
  }
  const optics: IAutoMovieFilmOptics = props.optics ??
    readRendererOptics(renderer);
  nameWhiteBalance(scene, optics);
  const targets: IFilmTargets = prepareFilmResponseTargets(
    stage,
    props.width,
    props.height,
    optics,
  );
  // Like the renderer's own draw, a plain one keeps the clear's alpha, and
  // writes light instead of a picture into a target that is not displayed.
  stage.final.uniforms.uAlpha!.value =
    props.alpha === undefined && !plain ? 0 : 1;
  stage.final.uniforms.uBlock!.value = props.supersample ?? 1;
  if (deep) stage.final.uniforms.uDither!.value = 0;
  const prior: IFilmResponseStagePrior = {
    target: renderer.getRenderTarget(),
    toneMapping: renderer.toneMapping,
    exposure: renderer.toneMappingExposure,
    autoClear: renderer.autoClear,
    shadowUpdate: renderer.shadowMap.autoUpdate,
    background: scene.background,
    cameraMask: camera.layers.mask,
  };
  const target: (THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }) | null = prior.target;
  stage.final.uniforms.uLinear!.value = uncut
    ? 2
    : plain && !deep && target !== null && target.isXRRenderTarget !== true
      ? 1
      : 0;
  const shown: readonly THREE.Object3D[] = listShownObjects(scene);
  const { masks: overlays, used }: IFilmOverlays = collectFilmOverlays(
    scene,
    shown,
  );
  let failures: unknown[] | undefined;
  try {
    withFrozenSceneMatrices(scene, (): void => {
      // 1. The scene's linear light, without the display overlays.
      for (const object of overlays.keys()) object.layers.mask = 0;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.toneMappingExposure = 1;
      renderer.autoClear = true;
      if (props.accumulated !== true) {
        renderer.setRenderTarget(targets.linear);
        drawBeautyScene(
          renderer,
          scene,
          camera,
          (): IFilmHaze | null =>
            applyFilmMediumPass(stage.medium, {
              ...props,
              linear: targets.linear,
              index: 0,
              shown,
            }),
          shown,
        );
      }

      // 2. The glare kernels, each at its pyramid level, and their sum.
      if (
        AutoMovieGeometryFilmPassOperations.filmGlareKernels(optics.glare).length !== 0
      )
        drawFilmGlare(stage, renderer, targets);

      // 3. The response, into the host's target.
      stage.quad.material = stage.final;
      renderer.setRenderTarget(prior.target);
      renderer.render(stage.frame, stage.camera);

      // 4. Display overlays over the picture, occluded by the scene's depth.
      if (overlays.size !== 0) {
        const bit: number = freeFilmOverlayLayer(used | prior.cameraMask);
        for (const object of overlays.keys()) object.layers.mask = bit;
        camera.layers.mask = bit;
        scene.background = null;
        renderer.autoClear = false;
        renderer.shadowMap.autoUpdate = false;
        renderer.render(scene, camera);
      }
    });
  } catch (error) {
    failures = [error];
  }
  for (const [object, mask] of overlays) object.layers.mask = mask;
  camera.layers.mask = prior.cameraMask;
  scene.background = prior.background;
  restoreFilmResponse(renderer, prior, failures);
}
