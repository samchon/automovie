import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import type { Frame } from "./Frame";

/**
 * A ride plan whose composition can sample posture and carrier together.
 */
export interface IWorkingSeatRidePlanPlan extends IAutoMovieMotionHumanActionPlan {
  /**
   * Select a posture with the carrier frame that placed it.
   */
  postureWithFrame: Frame;

}
