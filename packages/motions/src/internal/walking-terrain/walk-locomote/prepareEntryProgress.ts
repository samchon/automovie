import type { IAutoMovieMotionHumanWalkSteps } from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../../phase-clock/prepareMotionIntervalProgress";
import { WALK_LANDING_EVENT } from "../../walk-step-schedule/WALK_LANDING_EVENT";

/** Transfer the entered pelvis and trunk angles over the first swing. */
export function prepareEntryProgress(
  steps: Pick<IAutoMovieMotionHumanWalkSteps.IPlan, "events" | "end">,
): (t: number) => number {
  const landing: number = steps.events.find(
    ({ name, time }): boolean => time > 0 && WALK_LANDING_EVENT.test(name),
  )?.time ?? steps.end;
  return prepareMotionIntervalProgress(0, landing);
}
