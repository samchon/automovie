import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import type { IKey as IPrepareStepOverKey } from "./IKey";

/** Key postures at the times, stopped at both ends. */
export function keyPostures(
  read: IAutoMovieMotionHumanActionPlan.Read,
  times: readonly number[],
): IPrepareStepOverKey[] {
  return times.map(
    (time, index): IPrepareStepOverKey => ({
      type: index === 0 || index === times.length - 1 ? "stop" : "pass",
      time,
      posture: read(time),
    }),
  );
}
