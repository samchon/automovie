import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { prepareStepShuffleLocomotion } from "../locomotion-shuffle/prepareStepShuffleLocomotion";
import type { IStepLocomotion as IPrepareStepLocomotionStepLocomotion } from "../step-authoring/prepare-step-locomotion/IStepLocomotion";
import { prepare as prepareStepLocomotionPrepare } from "../step-authoring/prepare-step-locomotion/prepare";
import type { IHumanWalkStep } from "../walk-footprints/IHumanWalkStep";
import type { IHumanWalkPlan } from "../walk-footprints/IHumanWalkPlan";
import { planHumanWalk } from "../walk-footprints/planHumanWalk";
import { measureStepped } from "./measureStepped";

/**
 * Read a locomotion's seconds and footfalls for this body.
 */
export function stepMeasureLocomote(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
): IAutoMovieMotionHumanStep.ILocomoteMeasure {
  return readHumanValidation(context, () => {
    if (props.mode === "shuffle") return prepareStepShuffleLocomotion(context, props).measure();
    const stepped: IPrepareStepLocomotionStepLocomotion | undefined = prepareStepLocomotionPrepare(
      context,
      props,
    );
    if (stepped !== undefined) return measureStepped(context, stepped);
    const plan: IHumanWalkPlan = planHumanWalk(context, props);
    return {
      duration: plan.end,
      footfalls: plan.steps.map(
        (step: IHumanWalkStep): IAutoMovieMotionHumanStep.ILocomoteFootfall => ({
          side: step.side,
          time: step.lands,
          point: step.contact ?? AutoMovieEngineVector3.horizontal(step.ankle),
        }),
      ),
    };
  });
}
