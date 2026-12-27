import * as THREE from "three";

import { listShownObjects } from "../scene-assembly/listShownObjects";
import type { IFilmOverlays } from "./IFilmOverlays";
import type { IFilmSampleSum } from "./IFilmSampleSum";
import type { IFilmSampleSumPrior } from "./IFilmSampleSumPrior";
import type { IFilmSampleSumProps } from "./IFilmSampleSumProps";
import { collectFilmOverlays } from "./collectFilmOverlays";
import { drawBeautyScene } from "./drawBeautyScene";
import { prepareFilmSampleSumTargets } from "./prepareFilmSampleSumTargets";
import { restoreFilmResponse } from "./restoreFilmResponse";

/**
 * Render sample `index` of `count` into `linear` and add it to the sum; after
 * the last sample, write the average over `linear`'s colour.
 *
 * The scene's linear light is rendered exactly as the stage's single draw
 * does, and its associated colour and alpha are added to a sum held in two
 * 32-bit float targets that ping-pong, so a moving edge over a transparent
 * clear averages to partial coverage. Samples sum at unit weight and the last
 * one writes the sum times `1 / count` over the linear target's colour, so
 * `count` equal samples average to exactly their value and the linear target
 * keeps the last sample's depth. Sample 0 starts a new sum, so nothing of an
 * earlier second survives.
 *
 * The caller places the scene and the camera at the sample first, in sample
 * order. Display overlays are hidden while the scene renders, the renderer's
 * curve is none and its exposure one, and its target, curve, exposure and
 * clear policy and every overlay's layer mask are restored before returning
 * or throwing.
 */
export function addFilmSample(
  sum: IFilmSampleSum,
  props: IFilmSampleSumProps,
): void {
  const { renderer, linear } = props;
  const sums: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] =
    prepareFilmSampleSumTargets(sum, linear.width, linear.height);
  const prior: IFilmSampleSumPrior = {
    target: renderer.getRenderTarget(),
    toneMapping: renderer.toneMapping,
    exposure: renderer.toneMappingExposure,
    autoClear: renderer.autoClear,
  };
  const shown: readonly THREE.Object3D[] = props.shown ??
    listShownObjects(props.scene);
  const { masks: overlays }: IFilmOverlays = collectFilmOverlays(
    props.scene,
    shown,
  );
  const uniforms: Record<string, THREE.IUniform> = sum.material.uniforms;
  let failures: unknown[] | undefined;
  try {
    for (const object of overlays.keys()) object.layers.mask = 0;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.autoClear = true;
    renderer.setRenderTarget(linear);
    drawBeautyScene(renderer, props.scene, props.camera, props.march, shown);

    // Sample k reads sum target k mod 2 and writes the other.
    const write: THREE.WebGLRenderTarget = sums[(props.index + 1) % 2];
    uniforms.tSum!.value = sums[props.index % 2].texture;
    uniforms.tSample!.value = linear.texture;
    uniforms.uFirst!.value = props.index === 0 ? 1 : 0;
    uniforms.uScale!.value = 1;
    renderer.setRenderTarget(write);
    renderer.render(sum.frame, sum.camera);

    if (props.index === props.count - 1) {
      uniforms.tSample!.value = write.texture;
      uniforms.uFirst!.value = 1;
      uniforms.uScale!.value = 1 / props.count;
      renderer.setRenderTarget(linear);
      renderer.autoClear = false;
      renderer.render(sum.frame, sum.camera);
    }
  } catch (error) {
    failures = [error];
  }
  for (const [object, mask] of overlays) object.layers.mask = mask;
  restoreFilmResponse(renderer, prior, failures);
}
