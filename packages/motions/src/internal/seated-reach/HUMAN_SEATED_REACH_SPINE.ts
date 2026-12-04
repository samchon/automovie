import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The trunk's joints above the hips that flex a seated lean, from the lowest;
 * a rig without one leans by the others.
 */
export const HUMAN_SEATED_REACH_SPINE: readonly AutoMovieHumanoidBone[] = [
  "spine",
  "chest",
  "upperChest",
];
