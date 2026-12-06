import type { IAutoMovieFilmShading } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderFilmIndirectStage } from "../../scene/AutoMovieRenderFilmIndirectStage";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import { applyFilmIndirectPatch } from "./applyFilmIndirectPatch";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmIndirectStagePrior } from "./IFilmIndirectStagePrior";
import { occludeFilmIndirectStage } from "./occludeFilmIndirectStage";
import { prepareFilmIndirectProbes } from "./prepareFilmIndirectProbes";

/**
 * Measure the shading of one second, then draw the beauty pass with it.
 *
 * Without shading, or with a shading that asks for nothing, it only calls
 * `beauty`. Otherwise it patches every lit material once, bakes or reuses the
 * probes, measures occlusion, turns the asked terms on around `beauty` and off
 * again, and restores the renderer's target and clear policy and the scene's
 * background and override material before it returns or throws.
 */
export function drawFilmIndirectStage(
  stage: IFilmIndirectStage,
  props: AutoMovieRenderFilmIndirectStage.IDrawProps,
  beauty: () => void,
): void {
  const { shading }: typeof props = props;
  if (shading === undefined) {
    beauty();
    return;
  }
  if (shading.occlusion === undefined && shading.probes === undefined) {
    beauty();
    return;
  }
  props.scene.traverse((object: THREE.Object3D): void => {
    if (AutoMovieRenderThreeKind.isDrawn(object))
      for (const entry of [object.material].flat())
        applyFilmIndirectPatch(entry, stage.uniforms);
  });
  const { renderer, scene, camera }: typeof props = props;
  const prior: IFilmIndirectStagePrior = {
    target: renderer.getRenderTarget(),
    autoClear: renderer.autoClear,
    background: scene.background,
    override: scene.overrideMaterial,
  };
  try {
    // 3. The probes, baked again only when their lit state changed.
    if (shading.probes !== undefined)
      prepareFilmIndirectProbes(stage, renderer, scene, shading.probes);
    const occlusion: IAutoMovieFilmShading.IOcclusion | undefined =
      shading.occlusion;
    if (occlusion !== undefined)
      occludeFilmIndirectStage(stage, renderer, scene, camera, occlusion, props);

    // 6. The beauty pass with the measured terms on.
    renderer.setRenderTarget(prior.target);
    renderer.autoClear = prior.autoClear;
    stage.uniforms.uFilmProbesOn!.value = shading.probes === undefined ? 0 : 1;
    stage.uniforms.uFilmOcclusionOn!.value = occlusion === undefined ? 0 : 1;
    beauty();
  } finally {
    stage.uniforms.uFilmOcclusionOn!.value = 0;
    stage.uniforms.uFilmProbesOn!.value = 0;
    scene.overrideMaterial = prior.override;
    scene.background = prior.background;
    renderer.setRenderTarget(prior.target);
    renderer.autoClear = prior.autoClear;
  }
}
