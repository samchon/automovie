import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieModel,
  IAutoMovieRealizeBicubicAtlas64,
  IAutoMovieRecoveryAtlasCompilation,
} from "@automovie/interface";

/** Compiles a saved bicubic atlas into recipe and generated metre geometry. */
export function compileRecoveryAtlas(
  geometry: IAutoMovieBicubicAtlasGeometry,
): IAutoMovieRecoveryAtlasCompilation {
  const generated: IAutoMovieRealizeBicubicAtlas64.IResult =
    AutoMovieEngineGeometry.realizeBicubicAtlas64(geometry);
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
  return {
    recipeModel: {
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
    },
    compiledModel: {
      ...base,
      parts: generated.mesh.indices!.length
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
    },
    realization: {
      complete: generated.complete,
      approximationQualified: generated.approximationQualified,
      diagnostics: generated.diagnostics,
      counts: generated.counts,
    },
    primitiveRanges: generated.primitiveRanges,
  };
}
