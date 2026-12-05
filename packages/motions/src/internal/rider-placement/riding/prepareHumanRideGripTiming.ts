import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { IHumanRideGripTimingTiming } from "./humanRideGripTiming";

/**
 * The hands' grip on a ride's implement over an overlay (`HumanHoldHandles`,
 * `HumanLeadHorse`, `HumanTendHorse`): the hands acquire it over the
 * transition, hold it, and release it over a last transition, the fingers'
 * closure a minimum-jerk ratio of the nearer transition's progress.
 * Parameter transition: The acquire and release seconds.
 * Parameter end: The overlay's own length, seconds.
 * Returns: The grip's start and end ratios and its closure at a second.
 */
export function prepareHumanRideGripTiming(
  transition: number,
  end: number,
): IHumanRideGripTimingTiming {
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    on: transition / end,
    off: 1 - transition / end,
    closure: (t: number): number =>
      share(Math.min(1, t / transition, (end - t) / transition)),
  };
}
