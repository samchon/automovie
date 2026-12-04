import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_HIP_FLEXION } from "../../compose/internal/HUMAN_TRUNK_POSE_HIP_FLEXION";
import { prepareHumanTrunkPoseLevel } from "./prepareHumanTrunkPoseLevel";
import { prepareHumanTrunkPosePelvisLimit } from "../../compose/internal/prepareHumanTrunkPosePelvisLimit";

/*
 * The hip flexion the legs leave the hinge, degrees: `pelvisLimit` over the
 * leg goals' ankles, less the pelvis's own pitch; the whole margin of the
 * hip's range when the posture holds no leg goals.
 */
export function prepareHumanTrunkPoseHingeRoom(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const limit: ReturnType<typeof prepareHumanTrunkPosePelvisLimit> =
    prepareHumanTrunkPosePelvisLimit(body);
  const level: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
    prepareHumanTrunkPoseLevel(body);
  return (posture: IAutoMovieMotionHumanPosture): number => {
    const left: IAutoMovieVector3 | undefined = posture.limbs.leftLeg?.point;
    const right: IAutoMovieVector3 | undefined = posture.limbs.rightLeg?.point;
    if (left === undefined || right === undefined)
      return HUMAN_TRUNK_POSE_HIP_FLEXION;
    return Math.max(
      0,
      limit(level(posture), posture.yaw, { left, right }) - posture.pitch,
    );
  };
}
