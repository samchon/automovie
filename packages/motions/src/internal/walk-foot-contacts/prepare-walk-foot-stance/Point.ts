import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A fixed foot point's place at a placement.
 */
export type Point = (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
) => IAutoMovieVector3;
