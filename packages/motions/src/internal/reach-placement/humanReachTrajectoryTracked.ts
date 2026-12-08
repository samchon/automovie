import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { moving } from "./human-reach-trajectory-tracked/moving";
import { humanReachTrajectoryLive } from "./humanReachTrajectoryLive";

/**
 * Whether a target is read at every second when its tracking is unstated
 * (`IAutoMovieMotionGoal.track`): one on an entity that moves on its own,
 * a performer (`live`) or a prop with its own motion
 * (`IAutoMovieMotionHumanProp.motion`: a vehicle on its trajectory, a lift, a
 * scene-animated door), whatever is laid on it, a grip on its handle, a
 * palm on its panel, a foot on its deck or a path traced on it. Any other
 * target is read once, at the opening of the window that holds it.
 * Parameter context: The occurrence's context.
 * Parameter target: The target.
 * Returns: Whether it is read at every second.
 */
export function humanReachTrajectoryTracked(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): boolean {
  if (target.type === "offset")
    return humanReachTrajectoryTracked(context, target.of);
  if (target.type === "surfacePatch")
    return (
      ("kind" in target.of
        ? target.of.kind === "none" ||
          target.of.frame !== "world" ||
          target.of.normal === undefined
        : target.of.type === "site" ||
          humanReachTrajectoryTracked(context, target.of)) ||
      (target.placement.type === "nearest" &&
        humanReachTrajectoryTracked(context, target.placement.toward))
    );
  return humanReachTrajectoryLive(context, target) || moving(context, target);
}
