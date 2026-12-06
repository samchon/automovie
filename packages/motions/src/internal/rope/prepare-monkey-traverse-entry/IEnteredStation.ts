import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

export interface IEnteredStation {
  station: number;
  hold: IAutoMovieMotionHumanBase.IHold;
}
