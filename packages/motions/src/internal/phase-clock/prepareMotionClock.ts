import type { IAutoMovieMotionClock } from "@automovie/interface";

import type { IMotionIntervalPrepared } from "./IMotionIntervalPrepared";

/**
 * Bind the clock's uniform and eased readers once for a fixed window.
 *
 * @param clock The source of the `linear` and `ratio` timing laws.
 * @param start The window's opening instant.
 * @param end The window's closing instant.
 * @returns Both readers in action-local seconds.
 */
export function prepareMotionClock(
  clock: Pick<IAutoMovieMotionClock, "linear" | "ratio">,
  start: string,
  end: string,
): IMotionIntervalPrepared {
  return {
    linear: clock.linear(start, end),
    progress: clock.ratio(start, end),
  };
}
