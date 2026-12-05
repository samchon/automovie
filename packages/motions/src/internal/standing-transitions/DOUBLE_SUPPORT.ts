import type { IAutoMovieMotionHumanPhasesScaled } from "@automovie/interface";

/**
 * Entry and transfer each take 8% of the legacy crossing clock in
 * `everyday/internal/stepOverPath.ts`, which sets the provisional timing.
 */
export const DOUBLE_SUPPORT: IAutoMovieMotionHumanPhasesScaled = {
  type: "scaled",
  duration: 0.192,
  by: "hipHeight",
  reference: 0.92909,
};
