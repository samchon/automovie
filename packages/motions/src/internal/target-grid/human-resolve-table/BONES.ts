import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The joints the resolve table lists: the trunk and the head, and the left
 * limbs, which the right mirror.
 */
export const BONES: readonly AutoMovieHumanoidBone[] = [
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "leftShoulder",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "leftIndexProximal",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
];
