import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanStrikingRecord,
} from "@automovie/interface";

/**
 * Each limb's end joint, as a strike record names it.
 */
export const ENDS: Readonly<
  Record<AutoMovieHumanLimb, IAutoMovieMotionHumanStrikingRecord.IRecord["limb"]>
> = {
  leftArm: "leftHand",
  rightArm: "rightHand",
  leftLeg: "leftFoot",
  rightLeg: "rightFoot",
};
