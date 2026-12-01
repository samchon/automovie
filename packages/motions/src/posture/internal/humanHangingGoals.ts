import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { poseBones } from "./poseBones";
import { resolveHumanPosture } from "./resolveHumanPosture";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * A posture whose hands are their own goals: each hand where the posture shows
 * it, its wrist and turn, the elbow as the bend hint, so a planned arm trajectory
 * ending on the hanging hands (`trajectoryArmGoal`) reads a goal at its last
 * instant, where a law's eased hand goals have none left.
 * Parameter body: The body.
 * Parameter posture: The posture, its arms hanging.
 * Returns: The posture with both arms' goals at their hands.
 */
export function humanHangingGoals(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const bones: IAutoMovieResolvedBones = poseBones(
    body,
    resolveHumanPosture(body, posture).pose,
  );
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  for (const side of ["left", "right"] as const) {
    const hand: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    limbs[`${side}Arm`] = {
      point: hand.worldPosition,
      rotation: hand.worldRotation,
      bend: bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
    };
  }
  return { ...posture, limbs };
}
