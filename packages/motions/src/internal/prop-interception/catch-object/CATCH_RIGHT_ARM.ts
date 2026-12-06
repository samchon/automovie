import type { ICatchArm } from "./ICatchArm";

/** The right arm's goal among a posture's limbs. */
export const CATCH_RIGHT_ARM: ICatchArm = {
  read: (limbs) => limbs?.rightArm,
  write: (limbs, rightArm) => ({ ...limbs, rightArm }),
};
