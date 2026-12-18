import type { IAutoMovieFilmPassPlan } from "@automovie/interface";
import * as THREE from "three";

/**
 * Make one planned film target, edge-clamped and without mipmaps, read through
 * `filter`. The caller owns the target and its depth texture.
 */
export function createFilmPassTarget(
  plan: IAutoMovieFilmPassPlan.ITarget,
  filter: typeof THREE.LinearFilter | typeof THREE.NearestFilter,
): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(plan.width, plan.height, {
    type: plan.format === "rgba32f" ? THREE.FloatType : THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: filter,
    magFilter: filter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    generateMipmaps: false,
    depthBuffer: plan.depth !== null,
    ...(plan.depth === "texture"
      ? { depthTexture: new THREE.DepthTexture(plan.width, plan.height) }
      : {}),
  });
}
