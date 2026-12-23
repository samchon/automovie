import * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmTargets } from "./IFilmTargets";

/**
 * Blur the linear frame by every kernel at its level, building the pyramid as
 * deep as the deepest kernel, rows then columns, and add the blurs by weight
 * into the spread the final pass reads.
 *
 * The first kernel overwrites the spread and each further one is added to it,
 * so any number of kernels needs one sampler in the final pass.
 */
export function drawFilmGlare(
  stage: IFilmResponseStage,
  renderer: IAutoMovieRenderFilmResponseRenderer,
  targets: IFilmTargets,
): void {
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    stage.quad;
  const frame: THREE.Scene = stage.frame;
  const camera: THREE.OrthographicCamera = stage.camera;
  function pass(
    material: THREE.RawShaderMaterial,
    output: THREE.WebGLRenderTarget,
  ): void {
    quad.material = material;
    renderer.setRenderTarget(output);
    renderer.render(frame, camera);
  }
  const levels: THREE.WebGLRenderTarget[] = [
    targets.linear,
    ...targets.pyramid,
  ];
  for (let level: number = 1; level < levels.length; ++level) {
    stage.downsample.uniforms.tSource!.value = levels[level - 1]!.texture;
    pass(stage.downsample, levels[level]!);
  }
  const uniforms: Record<string, THREE.IUniform> = stage.blur.uniforms;
  for (const kernel of targets.kernels) {
    const source: THREE.WebGLRenderTarget = levels[kernel.plan.level]!;
    const weights: number[] = stage.weights;
    weights.fill(0);
    kernel.plan.weights.forEach((value: number, offset: number): void => {
      weights[offset] = value;
    });
    uniforms.uRadius!.value = kernel.plan.weights.length - 1;
    uniforms.tSource!.value = source.texture;
    stage.step.set(1 / source.width, 0);
    pass(stage.blur, kernel.across);
    uniforms.tSource!.value = kernel.across.texture;
    stage.step.set(0, 1 / source.height);
    pass(stage.blur, kernel.output);
  }

  const cleared: boolean = renderer.autoClear;
  renderer.autoClear = false;
  try {
    targets.kernels.forEach((kernel, index: number): void => {
      stage.gather.uniforms.tSource!.value = kernel.output.texture;
      stage.gather.uniforms.uWeight!.value = kernel.plan.weight;
      stage.gather.blending = index === 0 ? THREE.NoBlending : THREE.CustomBlending;
      pass(stage.gather, targets.spread!);
    });
  } finally {
    renderer.autoClear = cleared;
  }
}
