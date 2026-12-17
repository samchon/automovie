import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../body-kinematics/HUMAN_BONES_FEET";
import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import type { IStand } from "./prepareFixedSeatGrounded-operations/IStand";

/** Check the actual ankle and material sole at the rig's angular resolution. */
export function prepareFixedSeatGrounded(
  body: IAutoMovieMotionHumanBody,
): (
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  pose: IAutoMoviePose,
) => boolean {
  const read: IHumanPoseBones = preparePoseBones(body, HUMAN_BONES_FEET);
  const leg: number = body.measure.thigh + body.measure.shank;
  return (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    pose: IAutoMoviePose,
  ): boolean => {
    const bones: IAutoMovieResolvedBones = read(pose);
    const stands: readonly IStand[] = [
      { foot: bones[AutoMovieCoreBoneIndex.leftFoot]!, goal: limbs.leftLeg },
      { foot: bones[AutoMovieCoreBoneIndex.rightFoot]!, goal: limbs.rightLeg },
    ];
    for (const { foot, goal } of stands) {
      if (
        !goal?.planted ||
        goal.contact === undefined ||
        goal.rotation === undefined
      )
        return false;
      const ankle: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        foot.worldPosition,
        goal.point,
      );
      const sole: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        ankle,
        AutoMovieCoreVector3.subtract(
          AutoMovieCoreQuaternion.rotateVector(
            foot.worldRotation,
            goal.contact,
          ),
          AutoMovieCoreQuaternion.rotateVector(goal.rotation, goal.contact),
        ),
      );
      // The allowed arc is the rig's angular resolution over the whole leg
      // and the sole lever, in the same order used for pelvic swing admission.
      const precision: number =
        (leg + AutoMovieCoreVector3.length(goal.contact)) *
        AutoMovieCoreRomTolerance *
        AutoMovieCoreQuaternion.DEG2RAD;
      if (
        AutoMovieCoreVector3.length(ankle) > precision ||
        AutoMovieCoreVector3.length(sole) > precision
      )
        return false;
    }
    return true;
  };
}
