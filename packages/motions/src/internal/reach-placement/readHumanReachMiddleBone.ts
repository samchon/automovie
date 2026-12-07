import { HUMAN_CHAIN_LIMB_BONES } from "../limb-chain-placement/HUMAN_CHAIN_LIMB_BONES";

/** A limb's middle segment's bone. */
export function readHumanReachMiddleBone(
  arm: boolean,
  left: boolean,
): "leftLowerArm" | "rightLowerArm" | "leftLowerLeg" | "rightLowerLeg" {
  const limb: keyof typeof HUMAN_CHAIN_LIMB_BONES = arm
    ? left
      ? "leftArm"
      : "rightArm"
    : left
      ? "leftLeg"
      : "rightLeg";
  return HUMAN_CHAIN_LIMB_BONES[limb][1];
}
