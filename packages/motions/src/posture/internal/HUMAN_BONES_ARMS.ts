import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * Both arms' chains: upper arm, forearm and hand on each side.
 */
export const HUMAN_BONES_ARMS: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
]);
