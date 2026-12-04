import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * A posture whose hands are their own goals: each hand where the posture shows
 * it, its wrist and turn, the elbow as the bend hint, so a planned arm trajectory
 * ending on the hanging hands (`trajectoryArmGoal`) reads a goal at its last
 * instant, where a law's eased hand goals have none left.
 * Parameter body: The body.
 * Returns: The reader of the posture with both arms' goals at their hands, from
 * the posture, its arms hanging.
 */
export function prepareHumanHangingGoals(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const resolve = prepareResolveHumanPosture(body);
  const pose = preparePoseBones(body);
  const arms = (["left", "right"] as const).map((side) => ({
    limb: `${side}Arm` as const,
    hand: AutoMovieEngineBoneIndex[`${side}Hand`],
    elbow: AutoMovieEngineBoneIndex[`${side}LowerArm`],
  }));
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const bones: IAutoMovieResolvedBones = pose(resolve(posture).pose);
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const { limb, hand: at, elbow } of arms) {
      const hand: IAutoMovieResolvedBone = bones[at]!;
      limbs[limb] = {
        point: hand.worldPosition,
        rotation: hand.worldRotation,
        bend: bones[elbow]!.worldPosition,
      };
    }
    return { ...posture, limbs };
  };
}
