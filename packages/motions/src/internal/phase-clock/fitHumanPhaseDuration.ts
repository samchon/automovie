import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

/**
 * Allocate an opening inside the total and retain at least the minimum tail.
 *
 * An opening that exhausts the total is clipped. A positive minimum can
 * extend the tail beyond the nominal total, such as a mandatory rest. The
 * clipping follows OpenTimelineIO `TimeRange::clamped` (`363d71e`,
 * `src/opentime/timeRange.h`).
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
