import * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmTargets } from "./IFilmTargets";

/**
 * Blur the linear frame by every kernel at its level, building the pyramid as
 * deep as the deepest kernel, and add the blurs by weight into the spread the
 * final pass reads. The passes of a kernel go to and fro between its two targets
 * and end in its output.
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
    let input: THREE.WebGLRenderTarget = source;
    kernel.plan.blurs.forEach(({ x, y, weights }, index: number): void => {
      stage.weights.fill(0);
      weights.forEach((value: number, offset: number): void => {
        stage.weights[offset] = value;
      });
      uniforms.uRadius!.value = weights.length - 1;
      uniforms.tSource!.value = input.texture;
      stage.step.set(x / source.width, y / source.height);
      input =
        (kernel.plan.blurs.length - index) % 2 === 1
          ? kernel.output
          : kernel.across;
      pass(stage.blur, input);
    });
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
