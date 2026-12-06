import type { IAutoMovieMotionManner } from "@automovie/interface";

/**
 * The modifiers of the absent manner, which leave every action as it is.
 */
export const MOTION_MANNER_NEUTRAL: IAutoMovieMotionManner.IModifiers = {
  tempo: 1,
  hold: 1,
  extent: 1,
  curvature: 0,
  bend: 0,
  step: 1,
  swing: 1,
};
