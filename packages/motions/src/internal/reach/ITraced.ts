import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffector,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A trace stage as the reach judges it: its index, its frame, its effector,
 * its opening and closing seconds, and the path's points at the smallest and the largest
 * size a pass can be drawn at, `count` per size.
 */
export interface ITraced {
  index: number;
  frame: IAutoMovieMotionFrameTarget;
  effector: IAutoMovieMotionHumanEffector;
  start: number;
  end: number;
  points: readonly IAutoMovieVector3[];
  count: number;
}
