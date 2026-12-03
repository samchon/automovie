import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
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
): humanRideGripTiming.ITiming {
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

/*
 * The ride grip's timing.
 */
export namespace humanRideGripTiming {
  /*
   * The grip's ratios and closure.
   */
  export interface ITiming {
    /*
     * The ratio the grip is acquired at.
     */
    on: number;

    /*
     * The ratio it is released from.
     */
    off: number;

    /*
     * The fingers' closure at a second.
     * Parameter t: Seconds into the overlay, clamped by the caller.
     * Returns: The closure's ratio, 0 open to 1 closed.
     */
    closure(t: number): number;
  }
}
