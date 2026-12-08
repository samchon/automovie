import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Read a prepared contact point from the current interval frames and ratio.
 */
export type IPoint = (
  ratio: number,
  sites: readonly IAutoMovieRigidTransform[],
) => IAutoMovieVector3;
