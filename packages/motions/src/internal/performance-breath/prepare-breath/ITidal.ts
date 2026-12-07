import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A bone and its clinical angles at one tidal breath, degrees. */
export type ITidal = readonly [AutoMovieHumanoidBone, IAutoMovieVector3];
