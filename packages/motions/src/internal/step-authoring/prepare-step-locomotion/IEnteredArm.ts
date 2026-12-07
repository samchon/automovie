import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** An arm joint and its committed angles at the gait join, in degrees. */
export interface IEnteredArm {
  bone: AutoMovieHumanoidBone;
  angles: readonly [number, number, number];
}
