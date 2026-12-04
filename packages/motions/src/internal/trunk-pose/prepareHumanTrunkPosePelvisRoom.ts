import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkPoseLevel } from "./prepareHumanTrunkPoseLevel";
import { prepareHumanTrunkPosePelvisLimit } from "../../compose/internal/prepareHumanTrunkPosePelvisLimit";

/*
 * The most the pelvis may take of a forward inclination from a posture, as
 * `sunk` reads it: `pelvisLimit` over the planted legs' ankles at the root
 * the pelvis would have level; unbounded when the posture holds no leg goals.
 * Parameter body: The body.
 * Returns: The reader of a posture's room, degrees, at least 0, or `Infinity`.
 */
export function prepareHumanTrunkPosePelvisRoom(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const limit: ReturnType<typeof prepareHumanTrunkPosePelvisLimit> =
    prepareHumanTrunkPosePelvisLimit(body);
  const level: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
    prepareHumanTrunkPoseLevel(body);
  return (posture: IAutoMovieMotionHumanPosture): number => {
    const left: IAutoMovieVector3 | undefined = posture.limbs.leftLeg?.point;
    const right: IAutoMovieVector3 | undefined = posture.limbs.rightLeg?.point;
    if (left === undefined || right === undefined) return Infinity;
    return limit(level(posture), posture.yaw, { left, right });
  };
}
