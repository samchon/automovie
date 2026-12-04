import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFrameTurn } from "../../../posture/internal/humanFrameTurn";
import { prepareHumanFootOffset } from "../../../posture/internal/prepareHumanFootOffset";
import type { IHumanMountFoot } from "./IHumanMountFoot";

/*
 * A leg goal on a foot's placement.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Returns: The goal on a placement, as the foot bears there or not.
 */
export function prepareHumanMountLeg(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (foot: IHumanMountFoot, planted: boolean) => IAutoMovieHumanLimbGoal {
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "ball",
  )();
  return (foot: IHumanMountFoot, planted: boolean): IAutoMovieHumanLimbGoal => ({
    point: foot.ankle,
    bend: foot.bend,
    rotation: humanFrameTurn(foot.yaw),
    planted,
    ...(planted ? { contact: ball } : {}),
  });
}
