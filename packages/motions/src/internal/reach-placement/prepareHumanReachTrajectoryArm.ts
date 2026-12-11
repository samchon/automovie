import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "./IHumanReachTrajectoryGoal";
import { prepareHumanReachTrajectoryArmResult } from "./prepareHumanReachTrajectoryArmResult";

/** Read the admitted arm goal for a raw internal trajectory caller. */
export function prepareHumanReachTrajectoryArm(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): HumanReachTrajectoryRead {
  return requireHumanValidation(prepareHumanReachTrajectoryArmResult(context, props));
}
