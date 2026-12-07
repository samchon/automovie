import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/** A composition can supply its outgoing posture to another plan. */
export interface IComposedHumanActionPlan extends IAutoMovieMotionHumanActionPlan {
  prepareOutgoing(): IAutoMovieMotionHumanActionPlan.Read;
  prepare?(): IComposedHumanActionPlan;
}
