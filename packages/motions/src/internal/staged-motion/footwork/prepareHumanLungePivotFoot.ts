import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";
import type { IHumanLungePivotSchedule } from "./IHumanLungePivotSchedule";
import type { IHumanLungePivotFoot } from "./IHumanLungePivotFoot";
import type { IHumanLungePivotStep } from "./IHumanLungePivotStep";

/**
 * A foot's heading at a second.
 * Parameter schedule: The steps.
 * Parameter side: The foot.
 * Returns: Its heading at a second since the action's start and, while it
 * swings, the swing's ratio.
 */
export function prepareHumanLungePivotFoot(
  schedule: IHumanLungePivotSchedule,
  side: AutoMovieHumanSide,
): (t: number) => IHumanLungePivotFoot {
  const began: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      schedule.steps.length,
      (i: number): number => schedule.steps[i]!.start,
    );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): IHumanLungePivotFoot => {
    // The last step that has begun.
    const index: number = began(t) - 1;
    const step: IHumanLungePivotStep | undefined = schedule.steps[index];
    if (step === undefined) return { heading: schedule.heading };
    const lift: number =
      step.start + (side === step.lead ? 0 : schedule.swing);
    const u: number = (t - lift) / schedule.swing;
    if (u <= 0) return { heading: step.from };
    if (u >= 1) return { heading: step.to };
    return {
      heading: step.from + (step.to - step.from) * share(u),
      swing: u,
    };
  };
}
