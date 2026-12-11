import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieResult,
} from "@automovie/interface";

import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { motionHumanToolCycles } from "../tool-use/motionHumanToolCycles";

/**
 * Plans the approach, strokes and return of a held one-handed tool.
 */
export function toolCycles(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanUseTool.IParams,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const plan: ReturnType<typeof motionHumanToolCycles> = motionHumanToolCycles({ ...context, params: props });
  if (plan.success) return { ...plan, value: prepareHumanPlan(planHumanAction(plan.value, context)) };
  return {
    ...plan,
    value: plan.value === null ? null : prepareHumanPlan(planHumanAction(plan.value, context)),
  };
}
