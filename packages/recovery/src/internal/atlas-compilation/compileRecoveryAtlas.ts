import { AutoMovieGeometryBicubicAtlasOperations } from "@automovie/geometry";
import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieGeometryError,
  IAutoMovieModel,
  IAutoMovieRecoveryAtlasCompilation,
  IAutoMovieResult,
} from "@automovie/interface";

import { recoveredModel } from "../artifact-reconstruction/recoveredModel";

/** Compiles a saved bicubic atlas into recipe and generated metre geometry. */
export function compileRecoveryAtlas(
  geometry: IAutoMovieBicubicAtlasGeometry,
): IAutoMovieResult<IAutoMovieRecoveryAtlasCompilation, IAutoMovieGeometryError, IAutoMovieRecoveryAtlasCompilation | Pick<IAutoMovieRecoveryAtlasCompilation, "recipeModel">> {
  const realization: ReturnType<typeof AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64> =
    AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64(geometry);
  const base: IAutoMovieModel = {
    id: "recovery.atlas",
    name: null,
    origin: "generated",
    parts: [],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
  };
  const recipeModel: IAutoMovieModel = {
    ...base,
    parts: [
      {
        id: "recovery.atlas.field",
        name: null,
        geometry,
        material: null,
        attachedBone: null,
        transform: null,
      },
    ],
  };
  if (!realization.success && realization.value === null)
    return { ...realization, value: { recipeModel } };
  const generated: NonNullable<(typeof realization)["value"]> = realization.value!;
  const value: IAutoMovieRecoveryAtlasCompilation = {
    recipeModel,
    compiledModel: recoveredModel(
      base.id,
      "compileRecoveryAtlas.ts",
      generated.mesh.indices!.length
        ? [
            {
              id: "recovery.atlas.field",
              name: null,
              geometry: { type: "mesh", mesh: generated.mesh },
              material: null,
              attachedBone: null,
              transform: null,
            },
          ]
        : [],
    ),
    realization: {
      complete: generated.complete,
      approximationQualified: generated.approximationQualified,
      diagnostics: generated.diagnostics,
      counts: generated.counts,
    },
    primitiveRanges: generated.primitiveRanges,
  };
  return { ...realization, value };
}
