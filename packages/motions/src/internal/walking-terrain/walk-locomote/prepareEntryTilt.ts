import type {
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../../phase-clock/prepareMotionIntervalProgress";

/** Carry the entry's tilt about the hips until the first new footfall. */
export function prepareEntryTilt(
  { pitch, roll }: IAutoMovieMotionHumanLean.IAngles,
  steps: Pick<IAutoMovieMotionHumanWalkSteps.IPlan, "events" | "end">,
): (t: number, forward: number) => IAutoMovieMotionHumanLean.IAngles {
  if (pitch === 0 && roll === 0)
    return (_t, forward) => ({ pitch: forward, roll: 0 });
  const landing: number = steps.events.find(
    ({ name, time }): boolean => time > 0 && /HeelStrike\d+$/.test(name),
  )?.time ?? steps.end;
  const through: (t: number) => number = prepareMotionIntervalProgress(
    0,
    landing,
  );
  return (t, forward) => {
    const rest: number = 1 - through(t);
    return { pitch: forward + pitch * rest, roll: roll * rest };
  };
}
