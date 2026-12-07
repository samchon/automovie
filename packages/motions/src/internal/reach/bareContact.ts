import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import { humanReachTrajectoryOwn } from "../reach-placement/humanReachTrajectoryOwn";
import { humanReachTrajectoryPartner } from "../reach-placement/humanReachTrajectoryPartner";

/** A bare body contact whose hand attitude is a preference. */
export function bareContact(
  context: IAutoMovieMotionHumanActionContext,
  goal: IAutoMovieMotionHumanEffectorGoal,
): boolean {
  return (
    goal.effector.type === "hand" &&
    goal.align === "contact" &&
    goal.freedom === undefined &&
    goal.tolerance?.rotation === undefined &&
    (humanReachTrajectoryOwn(context, goal.target) !== undefined ||
      humanReachTrajectoryPartner(context, goal.target) !== undefined)
  );
}
