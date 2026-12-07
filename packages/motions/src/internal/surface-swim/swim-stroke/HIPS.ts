import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The hip joints, which the plane carries: two distinct bones, so the list
 * needs no dedupe. The pin mean reads only the two hip origins after full
 * canonical admission.
 */
export const HIPS: readonly AutoMovieHumanoidBone[] = [
  "leftUpperLeg",
  "rightUpperLeg",
];
