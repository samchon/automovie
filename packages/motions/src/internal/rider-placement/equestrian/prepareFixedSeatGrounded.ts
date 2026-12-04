import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../../posture/internal/HUMAN_BONES_FEET";
import type { IHumanPoseBones } from "../../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";

/* Check the actual ankle and material sole at the rig's angular resolution. */
export function prepareFixedSeatGrounded(
  body: IAutoMovieMotionHumanBody,
): (limbs: IAutoMovieMotionHumanPosture["limbs"], pose: IAutoMoviePose) => boolean {
  const read: IHumanPoseBones = preparePoseBones(body, HUMAN_BONES_FEET);
  const leg: number = body.measure.thigh + body.measure.shank;
  return (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    pose: IAutoMoviePose,
  ): boolean => {
    const bones: IAutoMovieResolvedBones = read(pose);
    const stands: readonly IStand[] = [
      { foot: bones[AutoMovieEngineBoneIndex.leftFoot]!, goal: limbs.leftLeg },
      { foot: bones[AutoMovieEngineBoneIndex.rightFoot]!, goal: limbs.rightLeg },
    ];
    for (const { foot, goal } of stands) {
      if (!goal?.planted || goal.contact === undefined || goal.rotation === undefined)
        return false;
      const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        foot.worldPosition,
        goal.point,
      );
      const sole: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        ankle,
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineQuaternion.rotateVector(
            foot.worldRotation,
            goal.contact,
          ),
          AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
        ),
      );
      // The allowed arc is the rig's angular resolution over the whole leg
      // and the sole lever, in the same order used for pelvic swing admission.
      const precision: number =
        (leg + AutoMovieEngineVector3.length(goal.contact)) *
        AutoMovieEngineRomTolerance *
        AutoMovieEngineQuaternion.DEG2RAD;
      if (
        AutoMovieEngineVector3.length(ankle) > precision ||
        AutoMovieEngineVector3.length(sole) > precision
      )
        return false;
    }
    return true;
  };
}

/*
 * One foot and the goal of its leg.
 */
interface IStand {
  foot: IAutoMovieResolvedBone;
  goal: IAutoMovieHumanLimbGoal | undefined;
}
