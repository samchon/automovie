import type { IAutoMovieModel } from "@automovie/interface";
import type { ITake } from "@automovie/gallery";

/** Add the prepared local shard meshes to the same model as the intact prop. */
export function withSceneFractureParts(
  model: IAutoMovieModel,
  fracture: ITake.IFracture | undefined,
): IAutoMovieModel {
  return fracture === undefined ? model : {
    ...model,
    parts: [...model.parts, ...fracture.parts],
  };
}
