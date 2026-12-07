import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The world point of a foot's toe.
 */
export type IFlightToe = (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
) => IAutoMovieVector3;
