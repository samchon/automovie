import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { prepareStepShuffleLocomotion } from "../locomotion-shuffle/prepareStepShuffleLocomotion";
import type { IStepLocomotion as IPrepareStepLocomotionStepLocomotion } from "../step-authoring/prepare-step-locomotion/IStepLocomotion";
import { prepare as prepareStepLocomotionPrepare } from "../step-authoring/prepare-step-locomotion/prepare";
import type { IHumanWalkPlan } from "../walk-footprints/IHumanWalkPlan";
import { planHumanWalk } from "../walk-footprints/planHumanWalk";
import { placeStepped } from "./placeStepped";
import { placeWalk } from "./placeWalk";

/** Prepare at a known opening or at the beginning of an unplaced schedule. */
export function prepareLocomotion(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
  opening?: number,
): IAutoMovieMotionHumanStep.IPreparedLocomotion {
  if (props.mode === "shuffle")
    return prepareStepShuffleLocomotion(context, props);
  const prepared = prepareStepLocomotionPrepare(
    context,
    props,
    opening,
  );
  for (const warning of prepared.warnings ?? []) context.notice?.(warning);
  if (!prepared.success) for (const finding of prepared.errors) context.notice?.(finding);
  const stepped: IPrepareStepLocomotionStepLocomotion | undefined = prepared.success
    ? prepared.value
    : prepared.value ?? { end: 0, stages: [] };
  if (stepped !== undefined)
    return {
      end: stepped.end,
      place: <Instant extends string>(
        window: IAutoMovieMotionHumanStep.ILocomoteWindow<Instant>,
      ): IAutoMovieMotionHumanPreparedPart =>
        placeStepped(context, stepped, window, opening ?? window.phases.time(window.start)),
    };
  const plan: IHumanWalkPlan = planHumanWalk(context, props);
  return {
    end: plan.end,
    place: <Instant extends string>(
      window: IAutoMovieMotionHumanStep.ILocomoteWindow<Instant>,
    ): IAutoMovieMotionHumanPreparedPart =>
      placeWalk(context, plan, props, window, opening ?? window.phases.time(window.start)),
  };
}
