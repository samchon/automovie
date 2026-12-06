import type { ICatchArm } from "./ICatchArm";

/** The left arm's goal among a posture's limbs. */
export const CATCH_LEFT_ARM: ICatchArm = {
  read: (limbs) => limbs?.leftArm,
  write: (limbs, leftArm) => ({ ...limbs, leftArm }),
};
