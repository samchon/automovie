import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * One hand's bones: their names for a pose read, their indices into the read,
 * and the arm goal of the posture's limbs that lies at its side.
 */
export interface ISideBones {
  hand: "leftHand" | "rightHand";
  lowerArm: "leftLowerArm" | "rightLowerArm";
  upperArm: "leftUpperArm" | "rightUpperArm";
  handIndex: number;
  lowerArmIndex: number;
  upperArmIndex: number;
  goal(
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ): IAutoMovieHumanLimbGoal | undefined;
  arm(goal: IAutoMovieHumanLimbGoal): IAutoMovieMotionHumanPosture["limbs"];
}
