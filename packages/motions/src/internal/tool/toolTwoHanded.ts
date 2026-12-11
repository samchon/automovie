import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLongTool,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { motionHumanLongTool } from "../tool-use/motionHumanLongTool";

/**
 * Plans repeated chops, swings, digs or rakes with a long tool.
 */
export function toolTwoHanded(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLongTool.IParams,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const plan: ReturnType<typeof motionHumanLongTool> = motionHumanLongTool({ ...context, params: props });
  if (!plan.success) return plan;
  return { ...plan, value: prepareHumanPlan(planHumanAction(plan.value, context)) };
}
