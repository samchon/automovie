import type { IAutoMovieMotionHumanLimits } from "@automovie/interface";

/**
 * Two ranges of one axis at once: their intersection.
 */
export function both(
  a: IAutoMovieMotionHumanLimits.IRange,
  b: IAutoMovieMotionHumanLimits.IRange,
): IAutoMovieMotionHumanLimits.IRange {
  return {
    minimum: Math.max(a.minimum, b.minimum),
    maximum: Math.min(a.maximum, b.maximum),
  };
}
