import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import { type IWalkStepsOpening } from "../../compose/locomotion/IWalkStepsOpening";
import { type IWalkStepsPlanResult } from "../../compose/locomotion/IWalkStepsPlanResult";
import { type IWalkTempoClock } from "./IWalkTempoClock";
import { planWalkSteps } from "../../compose/locomotion/planWalkSteps";
import { walkClockEntrainment } from "./walkClockEntrainment";
import { walkWindowsEvents } from "../walk-cadence/walkWindowsEvents";

/*
 * Fit a designated station's film-time travel to the same clock used by the
 * step events and playback. At a fixed step frequency, walkers change step
 * length with speed (https://doi.org/10.1038/s41597-022-01817-1).
 * Parameter context: The resolved walk's cue, discipline and time origin.
 * Parameter input: The step planner's inputs, including any film-time travel.
 * Parameter lead: The requested first swing foot at a standing entry.
 * Returns: The step plan and any cue clock already prepared for it.
 */
export function walkClockSteps(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  input: IAutoMovieMotionHumanWalkSteps.IInput,
  lead?: AutoMovieHumanSide,
): IWalkClockStepsResult {
  let plan: IWalkStepsPlanResult = planWalkSteps(
    input,
    undefined,
    undefined,
    lead,
  );
  const travel: IAutoMovieMotionHumanWalkSteps.IInput["travel"] =
    input.travel;
  if (travel === undefined || context.params.cadence === undefined)
    return { plan };

  const opening: IWalkStepsOpening = plan.opening;
  for (;;) {
    const clock: IWalkTempoClock | null = walkClockEntrainment(context, {
      end: plan.end,
      events: walkWindowsEvents(plan),
    });
    if (clock === null) return { plan, clock };

    // Footprints and pelvis both read the station in film seconds. Fit
    // again if a different strike closes the new plan. The fixed opening
    // and step period keep the shared prefix of each clock identical.
    const start: number = clock.toFilm(opening.end);
    const fitted: IWalkStepsPlanResult = planWalkSteps(
      {
        ...input,
        travel: (t: number): number =>
          travel(clock.toFilm(t + opening.end) - start),
      },
      opening,
      (film: number): number => travel(film - start),
    );
    if (fitted.end === plan.end) return { plan: fitted, clock };
    plan = fitted;
  }
}

interface IWalkClockStepsResult {
  plan: IWalkStepsPlanResult;
  clock?: IWalkTempoClock | null;
}
