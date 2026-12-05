import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanWalkParams, IAutoMovieMotionHumanStep } from "@automovie/interface";
import { planHumanGait } from "../gait-admission/planHumanGait";
import { runGait } from "../gait-admission/runGait";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";

/**
 * Prepares a complete walk or run in the given gait.
 */
export function stepGait(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  props: IAutoMovieMotionHumanStep.IGait,
): IAutoMovieMotionHumanStep.IGaitPart {
  const plan: IHumanPlan = planHumanAction(
    planHumanGait(context, {
      ...props,
      gait: typeof props.gait === "string" ? runGait(props.gait) : props.gait,
    }),
    context,
  );
  return { ...prepareHumanPlan(plan), end: plan.end };
}
