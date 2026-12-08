import type {
  IAutoMovieMotionWarp,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A warp a point takes: the mode, the path's points at the window's opening
 * and landing, the path share when skewed, and the window's seconds.
 */
export interface IPrepareHumanWarpMovementMoved {
  mode: IAutoMovieMotionWarp.Mode;
  opening: IAutoMovieVector3;
  landing: IAutoMovieVector3;
  skew: ((t: number) => number) | undefined;
  start: number;
  end: number;
}
