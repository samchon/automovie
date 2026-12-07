import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStepShuffleLocomotion } from "../locomotion-shuffle/prepareStepShuffleLocomotion";
import type { IStepLocomotion as IPrepareStepLocomotionStepLocomotion } from "../step-authoring/prepare-step-locomotion/IStepLocomotion";
import { prepare as prepareStepLocomotionPrepare } from "../step-authoring/prepare-step-locomotion/prepare";
import type { IHumanWalkStep } from "../walk-footprints/IHumanWalkStep";
import type { IPlannedWalk } from "../walk-footprints/IPlannedWalk";
import { planHumanWalk } from "../walk-footprints/planHumanWalk";
import { measureStepped } from "./measureStepped";

/**
 * Read a locomotion's seconds and footfalls for this body.
 */
export function stepMeasureLocomote(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
): IAutoMovieMotionHumanStep.ILocomoteMeasure {
  try {
    if (props.mode === "shuffle") return prepareStepShuffleLocomotion(context, props).measure();
    const stepped: IPrepareStepLocomotionStepLocomotion | undefined = prepareStepLocomotionPrepare(
      context,
      props,
    );
    if (stepped !== undefined) return measureStepped(context, stepped);
    const planned: IPlannedWalk | IAutoMovieMotionHumanMeasureFailure =
      planHumanWalk(context, props);
    return planned.success
      ? {
          success: true,
          duration: planned.plan.end,
          footfalls: planned.plan.steps.map(
            (
              step: IHumanWalkStep,
            ): IAutoMovieMotionHumanStep.ILocomoteFootfall => ({
              side: step.side,
              time: step.lands,
              point: step.contact ?? AutoMovieEngineVector3.horizontal(step.ankle),
            }),
          ),
        }
      : planned;
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix }: AutoMovieMotionHumanRefusal = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
