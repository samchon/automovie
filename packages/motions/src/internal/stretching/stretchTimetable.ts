import type { IAutoMovieMotionManner, IAutoMovieMotionClock } from "@automovie/interface";

import { motionMannerTime } from "../phase-clock/motionMannerTime";
import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { STRETCH_ENTER } from "./STRETCH_ENTER";
import { motionClock } from "../phase-clock/motionClock";

/**
 * The stretch's timetable: entered over `ENTER`, held `hold`, left over
 * `ENTER`, the manner's tempo and hold factor applied; the reach ends as the
 * hold begins, the release opens the way out, the weight shifts halfway in
 * and lowers halfway out.
 * Parameter hold: The held seconds.
 * Parameter modifiers: The manner's timing.
 * Returns: The clock.
 */
export function stretchTimetable(
  hold: number,
  modifiers: IAutoMovieMotionManner.IModifiers,
): IAutoMovieMotionClock {
  const timed: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: STRETCH_ENTER,
      attack: 0,
      hold,
      retract: STRETCH_ENTER,
    }),
    modifiers,
  );
  const clock: IAutoMovieMotionClock = motionClock(timed.end, [
    ...timed.instants,
    { name: "enter", time: 0 },
    { name: "reachEnd", time: timed.time("ready") },
    { name: "release", time: timed.time("relax") },

    // A one-leg pose takes its weight onto the standing foot before the
    // other foot leaves the floor, and sets that foot down before it
    // takes the weight back (a support is released only after the next
    // one bears): the hips shift over the first half of the entry and
    // the foot lifts over the second, and the release runs the other way.
    { name: "shifted", time: timed.time("ready") / 2 },
    {
      name: "lowered",
      time: (timed.time("relax") + timed.end) / 2,
    },
  ]);
  return clock;
}
