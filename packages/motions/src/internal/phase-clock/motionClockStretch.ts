import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
} from "@automovie/interface";

import { MOTION_CLOCK_START } from "../../compose/internal/MOTION_CLOCK_START";
import { motionClock } from "./motionClock";

/*
 * A clock with each of its spans stretched by a factor of its own. A span
 * runs from one instant to the next in time order and is named by the instant
 * that opens it; the first span is opened by `start`.
 * Parameter clock: The clock.
 * Parameter factors: Each span's factor, in time order; positive.
 * Returns: The stretched clock, with the same instant names.
 * On a factor that is not positive.
 */
export function motionClockStretch(
  clock: IAutoMovieMotionClock,
  factors: readonly number[],
): IAutoMovieMotionClock {
  function span(
    opening: string,
    start: number,
    end: number,
    f: number,
  ): number {
    if (f <= 0)
      throw new Error(
        `The span "${opening}" opens is stretched by a positive factor`,
      );
    return f * (end - start);
  }
  const instants: IAutoMovieMotionClockInstant[] = [];
  let opener: IAutoMovieMotionClockInstant = {
    name: MOTION_CLOCK_START,
    time: 0,
  };
  let time: number = 0;
  for (const [k, instant] of clock.instants.entries()) {
    time += span(opener.name, opener.time, instant.time, factors[k]!);
    instants.push({ name: instant.name, time: time });
    opener = instant;
  }
  return motionClock(
    time +
      span(
        opener.name,
        opener.time,
        clock.end,
        factors[clock.instants.length]!,
      ),
    instants,
  );
}
