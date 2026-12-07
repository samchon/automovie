import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHandoverUprightFrame } from "./IHandoverUprightFrame";
import { handoverPosedYawGoal } from "./handoverPosedYawGoal";

/**
 * The posture of an instant at a yaw: the acting arm's goal with its rotation
 * there, every other goal as the frame holds it.
 *
 * @param side The acting hand.
 * @returns From the instant and a yaw (degrees about world up), the posture.
 */
export function prepareHandoverPosedYaw(
  side: AutoMovieHumanSide,
): (frame: IHandoverUprightFrame, yaw: number) => IAutoMovieMotionHumanPosture {
  return (frame: IHandoverUprightFrame, yaw: number): IAutoMovieMotionHumanPosture => ({
    ...frame.posture,
    limbs:
      side === "left"
        ? { ...frame.posture.limbs, leftArm: handoverPosedYawGoal(frame, yaw) }
        : { ...frame.posture.limbs, rightArm: handoverPosedYawGoal(frame, yaw) },
  });
}
