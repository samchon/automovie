import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/** Prepare the requested bones for a referenced body and posture. */
export function prepareReferenceOnlyBodyBones(
  indices: readonly number[],
): (bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBones {
  return (bones: IAutoMovieResolvedBones): IAutoMovieResolvedBones => {
    const only: (IAutoMovieResolvedBone | undefined)[] = [];
    for (const index of indices) only[index] = bones[index];
    return only;
  };
}
