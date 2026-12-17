import type { IAutoMovieMotionHumanPhasesScaled } from "@automovie/interface";

/**
 * How long both feet bear before the lead foot lifts and again before the trail
 * foot does: 8% each of a 2.4 s crossing (provisional).
 */
export const DOUBLE_SUPPORT: IAutoMovieMotionHumanPhasesScaled = {
  type: "scaled",
  duration: 0.192,
  by: "hipHeight",
  reference: 0.92909,
};
