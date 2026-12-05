import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLongTool, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { motionHumanLongTool } from "../motionHumanLongTool";

export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLongTool.IParams>,
): IAutoMovieMotionHumanActionPlan {
  return motionHumanLongTool(context);
}
