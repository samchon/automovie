import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ISwipeRead {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
  target: IAutoMovieVector3;
}
