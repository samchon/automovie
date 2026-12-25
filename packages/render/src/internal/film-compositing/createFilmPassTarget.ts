import type { IAutoMovieFilmPassPlan } from "@automovie/interface";
import * as THREE from "three";

/**
 * Make one planned film target, edge-clamped and without mipmaps, read through
 * `filter` and drawn with `samples` per texel, zero drawing without
 * multisampling, and with `count` textures of the kind. The caller owns the target and its depth texture.
 */
export function createFilmPassTarget(
  plan: IAutoMovieFilmPassPlan.ITarget,
  filter: typeof THREE.LinearFilter | typeof THREE.NearestFilter,
  samples: number = 0,
  count: number = 1,
): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(plan.width, plan.height, {
    type: plan.format === "rgba32f" ? THREE.FloatType : THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: filter,
    magFilter: filter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    generateMipmaps: false,
    samples,
    count,
    depthBuffer: plan.depth !== null,
    ...(plan.depth === "texture"
      ? { depthTexture: new THREE.DepthTexture(plan.width, plan.height) }
      : {}),
  });
}
