import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { mirrorHumanLimb } from "./mirrorHumanLimb";
import { mirrorHumanLimbGoal } from "./mirrorHumanLimbGoal";
import { mirrorHumanPose } from "./mirrorHumanPose";
import { prepareAdmitHumanLimbPose } from "./prepareAdmitHumanLimbPose";
import { prepareHumanLimbView } from "./prepareHumanLimbView";
import type { IHumanLimbRead } from "./IHumanLimbRead";
import { prepareHumanLimbGoalWorld } from "./prepareHumanLimbGoalWorld";
import { prepareHumanLimbRequest } from "./prepareHumanLimbRequest";
import type { IHumanLimbView } from "./IHumanLimbView";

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
  const view: ReturnType<typeof prepareHumanLimbView> = prepareHumanLimbView(
    body,
    limb,
  );
  const admit: ReturnType<typeof prepareAdmitHumanLimbPose> =
    prepareAdmitHumanLimbPose(body);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
  ): IHumanLimbRead => {
    const seen: IHumanLimbView = view(pose, goal, []);
    const image: IAutoMoviePose = left
      ? mirrorHumanPose(seen.pose)
      : seen.pose;
    let place: IHumanLimbRead["place"];
    const carried: IAutoMovieHumanLimbGoal = world(
      image,
      left ? mirrorHumanLimbGoal(goal) : goal,
      undefined,
      (point: IHumanLimbRead["place"]): void => {
        place = point;
      },
    );
    admit(pose);
    return {
      view: seen,
      left,
      image,
      request: request(image, carried),
      place: place!,
    };
  };
}
