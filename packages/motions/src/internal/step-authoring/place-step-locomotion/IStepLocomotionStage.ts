import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/** One gait plan and its placement in the surrounding clock. */
export interface IStepLocomotionStage {
  start: number;
  plan: IAutoMovieMotionHumanActionPlan;
  moving?: true;
}
