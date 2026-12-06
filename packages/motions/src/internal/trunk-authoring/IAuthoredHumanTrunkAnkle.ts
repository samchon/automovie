import type { IAutoMovieMotionHumanLimits } from "@automovie/interface";

/** An ankle's flexion range and its flexion as the window opens, degrees. */
export interface IAuthoredHumanTrunkAnkle {
  range: IAutoMovieMotionHumanLimits.IRange | undefined;
  now: number;
}
