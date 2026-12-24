import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieRigLink,
} from "@automovie/interface";

/**
 * Name the frames that move a model: the links of its rig in order, or the parts
 * of a model without one. A part with a skin is no frame of its own, since
 * the frames of its skin move it.
 */
export function playedFrames({ rig, parts }: IAutoMovieModel): string[] {
  if (rig) return rig.rig.links.map(({ id }: IAutoMovieRigLink): string => id);
  return parts
    .filter(({ geometry }: IAutoMovieModelPart): boolean =>
      geometry.type !== "mesh" || !geometry.mesh.skin)
    .map(({ id }: IAutoMovieModelPart): string => id);
}
