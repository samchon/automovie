import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IStrikeCorrection {
  at(t: number): IAutoMovieVector3;
  add(
    curve: IAutoMovieMotionHumanPreparedCurve,
  ): IAutoMovieMotionHumanPreparedCurve;
}
