import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionClock } from "../../internal/phase-clock/motionClock";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { motionMannerTime } from "../../internal/phase-clock/motionMannerTime";

/*
 * The sprint start's timetable: the crouch into the set position over
 * `athleticsClock.CROUCH` seconds (`onYourMarks` to `set`), the hold until the
 * `gun`, and with a drive the block exit over its seconds, the rear foot
 * leaving its block (`rearBlockOff`) at the drive's middle and the front at
 * `blockExit`, the end; without a drive the phrase closes a millisecond after
 * the gun. The manner scales the spans it does not fix.
 * Parameter hold: Seconds the set position is held before the gun.
 * Parameter drive: Seconds of the drive out of the blocks; none when absent.
 * Parameter modifiers: The manner's timing.
 * Returns: The clock, with the phrase's instants and the start's own.
 */
export function athleticsClock(
  hold: number,
  drive: number | undefined,
  modifiers: IAutoMovieMotionManner.IModifiers,
): IAutoMovieMotionClock {
  const timed: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: athleticsClock.CROUCH,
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

/*
 * The start's crouch.
 */
export namespace athleticsClock {
  /*
   * The crouch's seconds (provisional).
   */
  export const CROUCH: number = 1.5;
}
