import { AutoMovieFilmPass } from "@automovie/film";
import * as THREE from "three";

import type { AutoMovieRenderFilmResponseStage } from "../../scene/lighting/AutoMovieRenderFilmResponseStage";
import { drawWithStrands } from "../strand-coverage/drawWithStrands";
import { applyFilmMediumPass } from "../volumetric-lighting/applyFilmMediumPass";
import { readSceneMedium } from "../volumetric-lighting/readSceneMedium";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmResponseStagePrior } from "./IFilmResponseStagePrior";
import type { IFilmTargets } from "./IFilmTargets";
import { collectFilmOverlays } from "./collectFilmOverlays";
import { drawFilmGlare } from "./drawFilmGlare";
import { freeFilmOverlayLayer } from "./freeFilmOverlayLayer";
import { prepareFilmResponseTargets } from "./prepareFilmResponseTargets";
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
 * Without optics a scene carrying a medium is refused.
 */
export function drawFilmResponseStage(
  stage: IFilmResponseStage,
  props: AutoMovieRenderFilmResponseStage.IDrawProps,
): void {
  const { renderer, scene, camera, optics }: typeof props = props;
  if (optics === undefined) {
    if (readSceneMedium(scene) !== null)
      throw new Error(
        `At ${props.seconds} s the scene carries a medium, which needs the film's optics to draw`,
      );
    drawWithStrands(scene, (): void => renderer.render(scene, camera));
    return;
  }
  const targets: IFilmTargets = prepareFilmResponseTargets(
    stage,
    props.width,
    props.height,
    optics,
  );
  stage.final.uniforms.uAlpha!.value = props.alpha === undefined ? 0 : 1;
  const prior: IFilmResponseStagePrior = {
    target: renderer.getRenderTarget(),
    toneMapping: renderer.toneMapping,
    exposure: renderer.toneMappingExposure,
    autoClear: renderer.autoClear,
    shadowUpdate: renderer.shadowMap.autoUpdate,
    background: scene.background,
    cameraMask: camera.layers.mask,
  };
  const overlays: Map<THREE.Object3D, number> = collectFilmOverlays(scene);
  try {
    withFrozenSceneMatrices(scene, (): void => {
      // 1. The scene's linear light, without the display overlays.
      for (const object of overlays.keys()) object.layers.mask = 0;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.toneMappingExposure = 1;
      renderer.autoClear = true;
      if (props.accumulated !== true) {
        renderer.setRenderTarget(targets.linear);
        drawWithStrands(scene, (): void => renderer.render(scene, camera));
        applyFilmMediumPass(stage.medium, {
          ...props,
          linear: targets.linear,
          index: 0,
        });
      }

      // 2. The glare kernels, each at its pyramid level, and their sum.
      if (AutoMovieFilmPass.glareKernels(optics.glare).length !== 0)
        drawFilmGlare(stage, renderer, targets);

      // 3. The response, into the host's target.
      stage.quad.material = stage.final;
      renderer.setRenderTarget(prior.target);
      renderer.render(stage.frame, stage.camera);

      // 4. Display overlays over the picture, occluded by the scene's depth.
      if (overlays.size !== 0) {
        const bit: number = freeFilmOverlayLayer(scene, prior.cameraMask);
        for (const object of overlays.keys()) object.layers.mask = bit;
        camera.layers.mask = bit;
        scene.background = null;
        renderer.autoClear = false;
        renderer.shadowMap.autoUpdate = false;
        renderer.render(scene, camera);
      }
    });
  } finally {
    for (const [object, mask] of overlays) object.layers.mask = mask;
    camera.layers.mask = prior.cameraMask;
    scene.background = prior.background;
    renderer.setRenderTarget(prior.target);
    renderer.toneMapping = prior.toneMapping;
    renderer.toneMappingExposure = prior.exposure;
    renderer.autoClear = prior.autoClear;
    renderer.shadowMap.autoUpdate = prior.shadowUpdate;
  }
}
