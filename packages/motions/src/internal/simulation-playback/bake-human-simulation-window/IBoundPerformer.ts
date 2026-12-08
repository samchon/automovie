import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

/** A simulation subject and its bound displayed bone reader. */
export interface IBoundPerformer {
  subject: string;
  displayed: IAutoMovieMotionHumanPerformance.IDisplayedPerformer;
}
