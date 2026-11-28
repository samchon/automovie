import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * Replace only the selected bones' constraint fields, retaining all other
 * original records.
 */
export function withJointConstraint(
  skeleton: IAutoMovieSkeleton,
  bones: readonly AutoMovieHumanoidBone[],
  constraint: IAutoMovieJointConstraint | null,
): IAutoMovieSkeleton {
  return {
    ...skeleton,
    bones: skeleton.bones.map(
      (b: IAutoMovieBone): IAutoMovieBone =>
        bones.includes(b.bone) ? { ...b, constraint } : b,
    ),
  };
}
