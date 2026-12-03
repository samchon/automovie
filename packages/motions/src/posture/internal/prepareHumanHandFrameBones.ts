import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Include the hand's slot only once if it also carries the region. */
function requiredBones(
  hand: AutoMovieHumanoidBone,
  digit: AutoMovieHumanoidBone,
): readonly AutoMovieHumanoidBone[] {
  return digit === hand ? [hand] : [hand, digit];
}

export { requiredBones as prepareHumanHandFrameBones };
