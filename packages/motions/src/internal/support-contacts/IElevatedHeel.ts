import type {
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

export interface IElevatedHeel {
  identity: number;
  aim: IAutoMovieMotionHumanPerformanceAim.IResult;
  /** Check a fitted posture, or the displayed entry when omitted. */
  check(posture?: IAutoMovieMotionHumanPosture): void;
}
