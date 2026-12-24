import type {
  IAutoMovieBone,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

/**
 * Name the frames that move a model: the bones of its skeleton in order, or the
 * parts of a model without one. A part with a skin is no frame of its own, since
 * the frames of its skin move it.
 */
export function playedFrames({ skeleton, parts }: IAutoMovieModel): string[] {
  if (skeleton)
    return skeleton.bones.map(({ bone }: IAutoMovieBone): string => bone);
  return parts
    .filter(({ geometry }: IAutoMovieModelPart): boolean =>
      geometry.type !== "mesh" || !(geometry.mesh.skin ?? geometry.mesh.partSkin))
    .map(({ id }: IAutoMovieModelPart): string => id);
}
