import type { IAutoMovieMotionHumanRange } from "@automovie/interface";

/**
 * The motions of IAutoMovieMotionHumanRange.Motion, as data.
 */
export const HUMAN_RANGE_MOTIONS = [
  "flexion",
  "extension",
  "abduction",
  "adduction",
  "external",
  "internal",
] as const satisfies readonly NonNullable<IAutoMovieMotionHumanRange.Motion>[];
