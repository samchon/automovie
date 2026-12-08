import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLongTool,
  IAutoMovieMotionHumanPreparedPart,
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
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(
    planHumanAction(
      motionHumanLongTool({ ...context, params: props }),
      context,
    ),
  );
}
