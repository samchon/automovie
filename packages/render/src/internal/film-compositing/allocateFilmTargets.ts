import * as THREE from "three";

import type { IAutoMovieRenderFilmGlareKernel } from "../../scene/lighting/IAutoMovieRenderFilmGlareKernel";
import type { IFilmKernelTargets } from "./IFilmKernelTargets";
import type { IFilmTargets } from "./IFilmTargets";
import { planFilmGlareImplementation } from "./planFilmGlareImplementation";

/**
 * Make the film response stage's targets of a raster: the linear half-float
 * frame with its depth texture, the glare pyramid as deep as the deepest kernel
 * `AutoMovieRenderFilmResponseStage.planGlare` plans, and a pair of blur targets per kernel at its
 * level. The caller owns and disposes them.
 */
export function allocateFilmTargets(
  width: number,
  height: number,
): IFilmTargets {
  function target(
    w: number,
    h: number,
    depth: boolean,
  ): THREE.WebGLRenderTarget {
    return new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      generateMipmaps: false,
      depthBuffer: depth,
      ...(depth ? { depthTexture: new THREE.DepthTexture(w, h) } : {}),
    });
  }
  function size(level: number): [number, number] {
    return [
      Math.max(1, Math.ceil(width / 2 ** level)),
      Math.max(1, Math.ceil(height / 2 ** level)),
    ];
  }
  const plans: IAutoMovieRenderFilmGlareKernel[] =
    planFilmGlareImplementation(height);
  const deepest: number = Math.max(
    ...plans.map((plan: IAutoMovieRenderFilmGlareKernel): number => plan.level),
  );
  return {
    width,
    height,
    linear: target(width, height, true),
    pyramid: Array.from({ length: deepest }, (_: unknown, index: number) => {
      const [w, h]: [number, number] = size(index + 1);
      return target(w, h, false);
    }),
    kernels: plans.map(
      (
        plan: IAutoMovieRenderFilmGlareKernel,
      ): IFilmKernelTargets => {
        const [w, h]: [number, number] = size(plan.level);
        return {
          plan,
          across: target(w, h, false),
          output: target(w, h, false),
        };
      },
    ),
  };
}
