import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
} from "@automovie/interface";

import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";
import { motionClockResult } from "./motionClockResult";

/**
 * A clock with each of its spans stretched by a factor of its own. A span
 * runs from one instant to the next in time order and is named by the instant
 * that opens it; the first span is opened by `start`.
 *
 * @param clock The original action clock.
 * @param factor Each span's positive factor, read once at its opening.
 * @returns The stretched clock or a refusal if its times cannot be represented.
 * @throws {Error} If a generated factor is not positive and finite.
 */
export function motionClockStretch(
  clock: IAutoMovieMotionClock,
  factor: (opening: string) => number,
): ReturnType<typeof motionClockResult> {
  function span(
    opening: string,
    start: number,
    end: number,
  ): number {
    const f: number = factor(opening);
    if (!(f > 0 && Number.isFinite(f)))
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
  for (const instant of clock.instants) {
    time += span(opener.name, opener.time, instant.time);
    instants.push({ name: instant.name, time: time });
    opener = instant;
  }
  return motionClockResult(
    time + span(opener.name, opener.time, clock.end),
    instants,
  );
}
