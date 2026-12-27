import type { IAutoMovieFilmShading } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderFilmIndirectStage } from "../../scene/lighting/AutoMovieRenderFilmIndirectStage";
import { appendRenderFailures } from "../render-modes/appendRenderFailures";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import { isDrawn } from "../three-kinds/isDrawn";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmIndirectStagePrior } from "./IFilmIndirectStagePrior";
import { applyFilmIndirectPatch } from "./applyFilmIndirectPatch";
import { occludeFilmIndirectStage } from "./occludeFilmIndirectStage";
import { prepareFilmIndirectProbes } from "./prepareFilmIndirectProbes";
import { restoreFilmDestination } from "./restoreFilmDestination";
import { withFrozenSceneMatrices } from "./withFrozenSceneMatrices";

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
  // A hidden object is patched by the first picture that shows it.
  const shown: readonly THREE.Object3D[] = listShownObjects(props.scene);
  for (const object of shown) {
    if (!isDrawn(object)) continue;
    const material: THREE.Material | THREE.Material[] = object.material;
    if (Array.isArray(material)) {
      for (let i: number = 0; i < material.length; ++i)
        applyFilmIndirectPatch(material[i]!, stage.uniforms);
    } else {
      applyFilmIndirectPatch(material, stage.uniforms);
    }
  }
  const { renderer, scene, camera }: typeof props = props;
  const prior: IFilmIndirectStagePrior = {
    target: renderer.getRenderTarget(),
    autoClear: renderer.autoClear,
    background: scene.background,
    override: scene.overrideMaterial,
  };
  let failures: unknown[] | undefined;
  try {
    withFrozenSceneMatrices(scene, (): void => {
      // 3. The probes, baked again only when their lit state changed.
      if (shading.probes !== undefined)
        prepareFilmIndirectProbes(stage, renderer, scene, shading.probes);
      const occlusion: IAutoMovieFilmShading.IOcclusion | undefined =
        shading.occlusion;
      if (occlusion !== undefined)
        occludeFilmIndirectStage(stage, renderer, scene, camera, occlusion, props, shown);

      // 6. The beauty pass with the measured terms on.
      renderer.setRenderTarget(prior.target);
      renderer.autoClear = prior.autoClear;
      stage.uniforms.uFilmProbesOn!.value = shading.probes === undefined ? 0 : 1;
      stage.uniforms.uFilmOcclusionOn!.value = occlusion === undefined ? 0 : 1;
      beauty();
    });
  } catch (error) {
    failures = [error];
  }
  // These writes run for every sample. Keep them independent without
  // constructing a list of callbacks for a successful draw.
  try {
    stage.uniforms.uFilmOcclusionOn!.value = 0;
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  try {
    stage.uniforms.uFilmProbesOn!.value = 0;
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  try {
    scene.overrideMaterial = prior.override;
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  try {
    scene.background = prior.background;
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  restoreFilmDestination(renderer, prior.target, prior.autoClear, failures);
}
