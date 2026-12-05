import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLongTool, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { motionHumanLongTool } from "../motionHumanLongTool";

/** Plan a long tool stroke. */
export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLongTool.IParams>,
): IAutoMovieMotionHumanActionPlan {
  return motionHumanLongTool(context);
}
