import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The bones a posture places without solving a limb: the hips, the spine up to
 * the head with its eyes and jaw, and both shoulders.
 */
export const TRUNK: ReadonlySet<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>(
  [
    "hips",
    "spine",
    "chest",
    "upperChest",
    "neck",
    "head",
    "leftEye",
    "rightEye",
    "jaw",
    "leftShoulder",
    "rightShoulder",
  ],
);
