import * as THREE from "three";

import type { IFilmKernelTargets } from "./IFilmKernelTargets";

/**
 * The targets of one raster.
 */
export interface IFilmTargets {
  /**
   * Raster width in pixels.
   */
  width: number;

  /**
   * Raster height in pixels.
   */
  height: number;

  /**
   * The linear frame with its depth.
   */
  linear: THREE.WebGLRenderTarget;

  /**
   * Pyramid levels 1 and deeper, each half the one above, as deep as the
   * deepest kernel; empty until a second glares.
   */
  pyramid: THREE.WebGLRenderTarget[];

  /**
   * One pair of blur targets per glare kernel, in the kernels' order; empty
   * until a second glares.
   */
  kernels: IFilmKernelTargets[];

  /**
   * The weighted sum of the kernels' blurs at the full raster, which the final
   * pass reads; null until a second glares.
   */
  spread: THREE.WebGLRenderTarget | null;
}
