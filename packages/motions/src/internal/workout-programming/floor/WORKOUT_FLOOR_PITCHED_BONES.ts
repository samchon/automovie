import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Only shoulder and toe positions determine the pitch residual.
 */
export const WORKOUT_FLOOR_PITCHED_BONES: readonly AutoMovieHumanoidBone[] = [
  "leftUpperArm",
  "rightUpperArm",
  "leftToes",
  "rightToes",
];
