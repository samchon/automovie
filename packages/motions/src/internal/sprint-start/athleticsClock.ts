import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionClock } from "../phase-clock/motionClock";
import { motionMannerTime } from "../phase-clock/motionMannerTime";
import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";

/**
 * Prepare the sprint start clock from the crouch, the held set and the
 * release phases.
 */
export function athleticsClock(
  crouch: number,
  hold: number,
  drive: number | undefined,
  modifiers: IAutoMovieMotionManner.IModifiers,
): IAutoMovieMotionClock {
  const timed: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: crouch,
      attack: 0,
      hold,
      retract: drive ?? 0.001,
    }),
    modifiers,
  );
  const gun: number = timed.time("relax");
  const end: number = timed.end;
  return motionClock(timed.end, [
    ...timed.instants,
    { name: "onYourMarks", time: 0 },
    { name: "set", time: timed.time("ready") },
    { name: "gun", time: gun },
    ...(drive === undefined
      ? []
      : [
          { name: "rearBlockOff", time: gun + (end - gun) / 2 },
          { name: "blockExit", time: end },
        ]),
  ]);
}
