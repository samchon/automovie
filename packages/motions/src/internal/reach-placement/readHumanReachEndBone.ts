import { HUMAN_CHAIN_LIMB_BONES } from "../limb-chain-placement/HUMAN_CHAIN_LIMB_BONES";

/** A limb's end bone. */
export function readHumanReachEndBone(
  arm: boolean,
  left: boolean,
): "leftHand" | "rightHand" | "leftFoot" | "rightFoot" {
  const limb: keyof typeof HUMAN_CHAIN_LIMB_BONES = arm
    ? left
      ? "leftArm"
      : "rightArm"
    : left
      ? "leftLeg"
      : "rightLeg";
  return HUMAN_CHAIN_LIMB_BONES[limb][2];
}
