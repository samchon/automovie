import type {
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

/**
 * Each high five variant's meeting kind.
 */
export const HIGH_FIVE_KINDS: Readonly<
  Record<IAutoMovieMotionHumanHighFive.Kind, IAutoMovieMotionHumanMeeting.IShareOrdinary["kind"]>
> = { high: "highFive", low: "lowFive", fist: "fistBump" };
