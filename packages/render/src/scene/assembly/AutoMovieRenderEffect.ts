import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompiledEffect } from "@automovie/interface";
import type * as THREE from "three";

import { buildInstancedEffect as buildInstancedEffectInternal } from "../../internal/formation-instancing/buildInstancedEffect";
import type { IAutoMovieRenderEffectViewerObject } from "../viewer/IAutoMovieRenderEffectViewerObject";

/** Public operations for Auto Movie Render Effect. */
export namespace AutoMovieRenderEffect {
  /**
   * Build a compiled effect as fixed-capacity instances of its particle's shape.
   * Numeric particles come from the engine's absolute fixed-step sampler.
   *
   * A film needs no call: the film host builds one for every effect its
   * `AutoMovieRenderDrawnSource.shotEffects` declare and updates it at each placement of its shot. A
   * caller outside the film host adds the mesh to its scene, calls `update`
   * after each placement, removes the mesh and then releases it with
   * `dispose`.
   *
   * @param resolve Finds a material by the id that the effect cites.
   */
  export function buildInstancedEffect(
    effect: IAutoMovieCompiledEffect,
    resolve?: (id: string) => THREE.Material | undefined,
  ): IAutoMovieRenderEffectViewerObject {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      return buildInstancedEffectInternal(compiler.motion.physics, effect, resolve);
    } finally {
      compiler.close();
    }
  }
}
