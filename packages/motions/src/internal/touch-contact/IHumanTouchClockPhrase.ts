import type { IAutoMovieMotionHumanPhases, IAutoMovieMotionManner } from "@automovie/interface";

/** A reach, optional contact stroke, hold and return on one clock. */
export interface IHumanTouchClockPhrase {
  reach: IAutoMovieMotionHumanPhases.Length;
  stroke?: number;
  hold: number;
  manner?: IAutoMovieMotionManner;
  fixed?: boolean;
  contactEvents?: boolean;
}
