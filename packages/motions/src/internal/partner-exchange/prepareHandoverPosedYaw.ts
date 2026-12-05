import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { IHandoverUprightFrame } from "./IHandoverUprightFrame";

/**
 * The posture of an instant at a yaw: the acting arm's goal with its rotation
 * there, every other goal as the frame holds it.
 * Parameter side: The acting hand.
 * Returns: From the instant and a yaw (degrees about world up), the posture.
 */
export function prepareHandoverPosedYaw(
  side: AutoMovieHumanSide,
): (frame: IHandoverUprightFrame, yaw: number) => IAutoMovieMotionHumanPosture {
  return (frame: IHandoverUprightFrame, yaw: number): IAutoMovieMotionHumanPosture => ({
    ...frame.posture,
    limbs:
      side === "left"
        ? { ...frame.posture.limbs, leftArm: goalOf(frame, yaw) }
        : { ...frame.posture.limbs, rightArm: goalOf(frame, yaw) },
  });
}

/**
 * The acting arm's goal with its rotation at a yaw.
 */
function goalOf(
  frame: IHandoverUprightFrame,
  yaw: number,
): IAutoMovieHumanLimbGoal {
  const { point, ...rest }: typeof frame.goal = frame.goal;
  return { point, rotation: frame.rotation(yaw), ...rest };
}
