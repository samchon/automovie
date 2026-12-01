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
import { humanLimbGoalWorld } from "./humanLimbGoalWorld";
import { humanLimbRequest } from "./humanLimbRequest";
import type { IHumanLimbView } from "./IHumanLimbView";
import { admitHumanLimbPose } from "./HumanLimbView";

/*
 * A limb's request as the fit reads it (`IHumanLimbRead`).
 */
export function readHumanLimbRequest(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
): IHumanLimbRead {
  const view: IHumanLimbView = HumanLimbView(body, pose, limb, goal, []);
  const left: boolean = limb.startsWith("left");
  const image: IAutoMoviePose = left
    ? mirrorHumanPose(view.pose)
    : view.pose;
  const chain: AutoMovieHumanLimb = left ? mirrorHumanLimb(limb) : limb;
  const carried: IAutoMovieHumanLimbGoal = humanLimbGoalWorld(
    body,
    image,
    chain,
    left ? mirrorHumanLimbGoal(goal) : goal,
  );
  admitHumanLimbPose(body, pose);
  return { view, left, image, request: humanLimbRequest(body, image, chain, carried) };
}
