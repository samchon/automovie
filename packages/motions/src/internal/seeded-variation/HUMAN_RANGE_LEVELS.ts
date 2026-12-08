import type { AutoMovieMotionHumanRangeLevel } from "@automovie/interface";

/**
 * The share of each level (provisional; checked by the fit of the gesture
 * amplitudes and the reaction sizes that were converted onto them, listed in
 * the campaign's pull request).
 */
export const HUMAN_RANGE_LEVELS: Readonly<
  Record<AutoMovieMotionHumanRangeLevel, number>
> = {
  slight: 0.1,
  light: 0.25,
  half: 0.5,
  deep: 0.75,
  full: 0.9,
};
