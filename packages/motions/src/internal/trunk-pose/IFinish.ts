import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * One bone the final back adds to.
 */
export interface IFinish {
  bone: AutoMovieHumanoidBone;
  was: readonly [number, number, number];
  added: readonly [number, number, number];
}
