import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { mirrorHumanLimb } from "./mirrorHumanLimb";
import { mirrorHumanLimbGoal } from "./mirrorHumanLimbGoal";
import { mirrorHumanPose } from "./mirrorHumanPose";
import { HumanLimbView } from "./HumanLimbView";
import type { IHumanLimbRead } from "./IHumanLimbRead";
import { prepareHumanLimbGoalWorld } from "./humanLimbGoalWorld";
import { prepareHumanLimbRequest } from "./humanLimbRequest";
import type { IHumanLimbView } from "./IHumanLimbView";
import { admitHumanLimbPose } from "./HumanLimbView";

/*
 * A limb's request as the fit reads it (`IHumanLimbRead`).
 */
export function prepareReadHumanLimbRequest(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (pose: IAutoMoviePose, goal: IAutoMovieHumanLimbGoal) => IHumanLimbRead {
  const left: boolean = limb === "leftArm" || limb === "leftLeg";
  const chain: AutoMovieHumanLimb = left ? mirrorHumanLimb(limb) : limb;
  const world = prepareHumanLimbGoalWorld(body, chain);
  const request = prepareHumanLimbRequest(body, chain);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
  ): IHumanLimbRead => {
    const view: IHumanLimbView = HumanLimbView(body, pose, limb, goal, []);
    const image: IAutoMoviePose = left
      ? mirrorHumanPose(view.pose)
      : view.pose;
    const carried: IAutoMovieHumanLimbGoal = world(
      image,
      left ? mirrorHumanLimbGoal(goal) : goal,
    );
    admitHumanLimbPose(body, pose);
    return { view, left, image, request: request(image, carried) };
  };
}
