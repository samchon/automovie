import type {
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import { prepareEntryProgress } from "./prepareEntryProgress";

/** Carry the entry's tilt about the hips until the first new footfall. */
export function prepareEntryTilt(
  { pitch, roll }: IAutoMovieMotionHumanLean.IAngles,
  steps: Pick<IAutoMovieMotionHumanWalkSteps.IPlan, "events" | "end">,
  progress?: (t: number) => number,
): (t: number, forward: number) => IAutoMovieMotionHumanLean.IAngles {
  if (pitch === 0 && roll === 0)
    return (_t, forward) => ({ pitch: forward, roll: 0 });
  const through: (t: number) => number = progress ??
    prepareEntryProgress(steps);
  return (t, forward) => {
    const rest: number = 1 - through(t);
    return { pitch: forward + pitch * rest, roll: roll * rest };
  };
}
