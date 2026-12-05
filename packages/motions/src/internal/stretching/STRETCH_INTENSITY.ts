import type {
  AutoMovieMotionHumanRangeLevel,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

/**
 * How far into the range: `mild` half and `moderate` deep.
 */
export const STRETCH_INTENSITY: Readonly<
  Record<
    NonNullable<IAutoMovieMotionHumanStretch.IParams["depth"]>,
    AutoMovieMotionHumanRangeLevel
  >
> = { mild: "half", moderate: "deep" };
