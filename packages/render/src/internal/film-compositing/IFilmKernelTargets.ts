import * as THREE from "three";

import type { IAutoMovieRenderFilmGlareKernel } from "../../scene/lighting/IAutoMovieRenderFilmGlareKernel";

/**
 * The blur targets of one glare kernel at its level.
 */
export interface IFilmKernelTargets {
  /**
   * The kernel's plan at the last prepared second.
   */
  plan: IAutoMovieRenderFilmGlareKernel;

  /**
   * The frame blurred along rows.
   */
  across: THREE.WebGLRenderTarget;

  /**
   * The frame blurred along rows and columns.
   */
  output: THREE.WebGLRenderTarget;
}
