import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { planWalkApproach } from "../locomotion/planWalkApproach";

/**
 * Prepares a walk that stops a chest-relative gap from a target.
 */
export function stepApproach(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanApproach.IParams,
): IAutoMovieMotionHumanStep.IGaitPart {
  const plan: IHumanPlan = planHumanAction(
    planWalkApproach({ ...context, params: props }),
    context,
  );
  return { ...prepareHumanPlan(plan), end: plan.end };
}
