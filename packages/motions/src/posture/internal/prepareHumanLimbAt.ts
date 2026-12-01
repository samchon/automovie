import {
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mirrorHumanJoint } from "./mirrorHumanJoint";
import { mirrorHumanLimb } from "./mirrorHumanLimb";
import { mirrorHumanLimbGoal } from "./mirrorHumanLimbGoal";
import type { IHumanLimbPlaced } from "./IHumanLimbPlaced";
import type { IHumanLimbRead } from "./IHumanLimbRead";
import { humanLimbGoalWorld } from "./humanLimbGoalWorld";
import { humanLimbRequest } from "./humanLimbRequest";
import { readHumanLimbRequest } from "./readHumanLimbRequest";
import { mergeHumanLimbView } from "./HumanLimbView";

/*
 * One limb of one pose placed toward any point of one goal at a prescribed
 * swivel and bend branch, with no search, score or continuation. The records
 * the chain reads, their mirror image for a left limb and the engine's chain
 * setup are prepared once. Each call carries only its goal, moved to the point,
 * into the world and places the chain there. Keep the body, pose and goal
 * unchanged while the result is in use.
 * Parameter body: The performer's body.
 * Parameter pose: The pose before the limb is placed.
 * Parameter limb: The limb.
 * Parameter goal: Its goal, attached or not; each call replaces its point.
 * Returns: The limb placed at a point (the goal's frame, as goal.point), a
 * swivel, degrees, in the fit's seed frame (a left limb's in its mirror
 * image), and a branch, 0 or 1; null for a chain that is not hinged or is
 * degenerate.
 */
export function prepareHumanLimbAt(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
): (
  point: IAutoMovieVector3,
  swivel: number,
  branch: number,
) => IHumanLimbPlaced | null {
  const read: IHumanLimbRead = readHumanLimbRequest(body, pose, limb, goal);
  const placer: AutoMovieEngineMotionKinematics.IHingedChainPlacer =
    AutoMovieEngineMotionKinematics.prepareHingedChainAt(read.request);
  const chain: AutoMovieHumanLimb = read.left
    ? mirrorHumanLimb(limb)
    : limb;
  return (
    point: IAutoMovieVector3,
    swivel: number,
    branch: number,
  ): IHumanLimbPlaced | null => {
    const moved: IAutoMovieHumanLimbGoal = { ...goal, point };
    const carried: IAutoMovieHumanLimbGoal = humanLimbGoalWorld(
      body,
      read.image,
      chain,
      read.left ? mirrorHumanLimbGoal(moved) : moved,
    );
    return placed(
      pose,
      read,
      placer.place(humanLimbRequest(body, read.image, chain, carried), swivel, branch),
    );
  };
}

/*
 * A chain posed on the limb's read records merged back into the pose: the
 * chain is posed on the records it reads (`HumanLimbView`), a left limb's in
 * their mirror image, and the posed records are merged back.
 */
function placed(
  pose: IAutoMoviePose,
  read: IHumanLimbRead,
  posed: IHumanLimbPlaced | null,
): IHumanLimbPlaced | null {
  return posed === null
    ? null
    : {
        ...posed,
        pose: mergeHumanLimbView(
          pose,
          read.view,
          read.image.joints,
          posed.pose.joints,
          null,
          read.left
            ? mirrorHumanJoint
            : (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint,
        ),
      };
}
