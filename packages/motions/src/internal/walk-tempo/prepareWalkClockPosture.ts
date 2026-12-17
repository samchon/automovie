import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import type { IWalkTempoPlan } from "./IWalkTempoPlan";
import type { WalkTempoRead } from "./WalkTempoRead";

/**
 * Apply the same clock to the full and selectively prepared posture readers.
 */
export function prepareWalkClockPosture(
  plan: Pick<IWalkTempoPlan, "posture" | "preparePosture">,
  sourceTime: (t: number) => number,
  filmTime?: (t: number) => number,
): Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> {
  function onClock(
    source: WalkTempoRead,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return filmTime === undefined
      ? (t, projection, evaluation) =>
          source(sourceTime(t), projection, evaluation)
      : (t, projection, evaluation) => {
          const film: number = filmTime(t);
          return source(sourceTime(film), projection, evaluation, film);
        };
  }
  return {
    posture: onClock(plan.posture),
    ...(plan.preparePosture === undefined
      ? {}
      : {
          preparePosture: (channels) => onClock(plan.preparePosture!(channels)),
        }),
  };
}
