import type {
  IAutoMovieMotionPropLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The part of one launch the solve reads: its action-local span, the prop's
 * contact point on it and the prop's width across the hand.
 */
export interface IFlight {
  launch: IAutoMovieMotionPropLaunch;
  start: number;
  end: number;
  width: number;
  point(t: number): IAutoMovieVector3;
}
