import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkPoleFrameGoal } from "../locomotion/IWalkPoleFrameGoal";

/*
 * The posture with each holding hand's goal: its wrist and rotation, the
 * elbow left to the body where the rotation is met best (`strain`), the
 * hanging hint serving where no place is legal.
 * Parameter posture: The posture.
 * Parameter goals: The holding hands' goals.
 * Parameter bend: Each arm's elbow hint, world metres.
 * Returns: The posture with those goals.
 */
export function walkPoleFrameWrite(
  posture: IAutoMovieMotionHumanPosture,
  goals: readonly IWalkPoleFrameGoal[],
  bend: (side: AutoMovieHumanSide) => IAutoMovieVector3,
): IAutoMovieMotionHumanPosture {
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  for (const { side, wrist, rotation } of goals) {
    const goal: IAutoMovieHumanLimbGoal = {
      point: wrist,
      rotation,
      bend: bend(side),
      elbow: "strain",
    };
    if (side === "left") limbs.leftArm = goal;
    else limbs.rightArm = goal;
  }
  return { ...posture, limbs };
}
