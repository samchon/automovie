import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

/*
 * A scheduled swing and its position among that foot's footfalls.
 */
export interface IWalkStepFootFlight extends IAutoMovieMotionHumanWalkFoot.IScheduledSwing {
  place: number;
}
