import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanUseTool,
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
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(
    planHumanAction(
      motionHumanToolCycles({ ...context, params: props }),
      context,
    ),
  );
}
