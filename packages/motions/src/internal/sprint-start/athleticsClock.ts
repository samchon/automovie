import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionClock } from "../phase-clock/motionClock";
import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { motionMannerTime } from "../phase-clock/motionMannerTime";
import { SPRINT_START_CROUCH_SECONDS } from "./SPRINT_START_CROUCH_SECONDS";

/** Prepare the sprint start clock from the held set and release phases. */
export function athleticsClock(
  hold: number,
  drive: number | undefined,
  modifiers: IAutoMovieMotionManner.IModifiers,
): IAutoMovieMotionClock {
  const timed: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: SPRINT_START_CROUCH_SECONDS,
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
