import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTargetPerson,
} from "@automovie/interface";

import { readHumanPersonSite } from "../reference-frames/readHumanPersonSite";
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
  if (target.type === "surfacePatch") {
    // A person centre is its region's site on the subject, so it tracks as
    // a site does.
    const of: Exclude<
      IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre,
      IAutoMovieMotionTargetPerson
    > =
      "kind" in target.of && target.of.kind === "person"
        ? readHumanPersonSite(target.of)
        : target.of;
    return (
      ("kind" in of
        ? of.kind === "none" || of.frame !== "world" || of.normal === undefined
        : of.type === "site" || humanReachTrajectoryTracked(context, of)) ||
      (target.placement.type === "nearest" &&
        humanReachTrajectoryTracked(context, target.placement.toward))
    );
  }
  return humanReachTrajectoryLive(context, target) || moving(context, target);
}
