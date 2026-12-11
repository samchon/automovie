import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { planHumanGait } from "../gait-admission/planHumanGait";
import { runGait } from "../gait-admission/runGait";

/**
 * Prepares a complete walk or run in the given gait.
 */
export function stepGait(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  props: IAutoMovieMotionHumanStep.IGait,
): IAutoMovieResult<IAutoMovieMotionHumanStep.IGaitPart, IAutoMovieMotionError, IAutoMovieMotionHumanStep.IGaitPart | null> {
  const gait = planHumanGait(context, {
    ...props,
    gait: typeof props.gait === "string" ? runGait(props.gait) : props.gait,
  });
  return gait.success
    ? { ...gait, value: part(gait.value) }
    : { ...gait, value: gait.value === null ? null : part(gait.value) };

  function part(value: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanStep.IGaitPart {
    const plan: IHumanPlan = planHumanAction(value, context);
    return { ...prepareHumanPlan(plan), end: plan.end };
  }
}
