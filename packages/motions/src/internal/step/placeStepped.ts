import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanStep, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import type { IStepLocomotion as IPrepareStepLocomotionStepLocomotion } from "../step-authoring/prepare-step-locomotion/IStepLocomotion";
import type { IStepLocomotionStage as IPlaceStepLocomotionStepLocomotionStage } from "../step-authoring/place-step-locomotion/IStepLocomotionStage";
import { place as placeStepLocomotionPlace } from "../step-authoring/place-step-locomotion/place";

/** Place a stepped schedule without replanning its gait or fitting its feet. */
export function placeStepped<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  stepped: IPrepareStepLocomotionStepLocomotion,
  window: IAutoMovieMotionHumanStep.ILocomoteWindow<Instant>,
  start: number,
): IAutoMovieMotionHumanPreparedPart {
  const end: number = window.phases.time(window.end);
  const arrival: number = start + stepped.end;
  AutoMovieMotionHumanRefusal.Bound.least("end", end, arrival, "s");
  if (stepped.stages.length === 0)
    return AutoMovieMotionHumanBase.entered(context, { phases: window.phases });
  const stages: IPlaceStepLocomotionStepLocomotionStage[] = stepped.stages.map(
    (stage: IPlaceStepLocomotionStepLocomotionStage): IPlaceStepLocomotionStepLocomotionStage => ({
      ...stage,
      start: start + stage.start,
    }),
  );
  const part: IAutoMovieMotionHumanPreparedPart = placeStepLocomotionPlace(
    context.entry,
    stages,
    arrival,
    window.phases.end,
  );
  return stepped.profile === undefined
    ? part
    : {
        ...part,
        variations: [...stepped.profile.uses, ...part.variations],
      };
}
