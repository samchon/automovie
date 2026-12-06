import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * One joint's angles at the landing and in the stance.
 */
export interface IJointBlend {
  bone: keyof IAutoMovieMotionHumanPosture["joints"];
  a: readonly [number, number, number];
  b: readonly [number, number, number];
}
