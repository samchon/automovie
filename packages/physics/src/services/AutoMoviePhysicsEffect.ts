import type { IAutoMovieCompiledEffect, IAutoMovieEffectSample } from "@automovie/interface";

import { prepareEffectSample } from "../internal/effect-runtime/prepareEffectSample";

/** Particle motion and appearance over a compiled effect's fixed clock. */
export namespace AutoMoviePhysicsEffect {
  /** Read an effect at an absolute time in seconds, in any order. */
  export interface IReader {
    (time: number): IAutoMovieEffectSample;

    /** Greatest number of particles that can appear together in one sample. */
    readonly capacity: number;
  }

  /**
   * Prepare one stream from the admitted recipe, seed and world bounds.
   * Keep the compiled input unchanged while its reader is in use.
   *
   * @param onUnrepresentable Reports a particle index outside the safe integer range.
   */
  export function prepare(
    effect: IAutoMovieCompiledEffect,
    onUnrepresentable?: (stop: number) => void,
  ): IReader {
    return prepareEffectSample(effect, onUnrepresentable);
  }
}
