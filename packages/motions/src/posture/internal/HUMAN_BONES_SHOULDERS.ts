import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * Both upper arms, the bones whose roots are the shoulders.
 */
export const HUMAN_BONES_SHOULDERS: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "leftUpperArm",
  "rightUpperArm",
]);
