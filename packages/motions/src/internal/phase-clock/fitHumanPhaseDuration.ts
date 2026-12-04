import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

/**
 * Allocate an opening and retain the minimum tail.
 *
 * Clipping follows OpenTimelineIO `TimeRange::clamped` at `363d71e`,
 * `src/opentime/timeRange.h`.
 */
export function fitHumanPhaseDuration(
  total: number,
  opening: number,
  minimum: number = 0,
): IAutoMovieMotionHumanPhases.IFittedDuration {
  return {
    opening: Math.min(opening, total),
    remaining: Math.max(minimum, total - opening),
  };
}
