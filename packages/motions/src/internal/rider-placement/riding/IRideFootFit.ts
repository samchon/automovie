import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** One projection of a seated pose and its world-space socket bones, in request order. */
export interface IRideFootFit {
  input: Float64Array;
  frames: readonly IAutoMovieRigidTransform[];
}
