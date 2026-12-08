import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

export interface IPerformer {
  subject: string;
  displayed: Pick<IAutoMovieMotionHumanPerformance.IDisplayedPerformer, "body">;
}
