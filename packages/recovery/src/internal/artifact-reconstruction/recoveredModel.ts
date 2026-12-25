import type {
  IAutoMovieModelPart,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";

/** Supply generated metre geometry without assigning a compiler content key. */
export function recoveredModel(
  id: string,
  parts: IAutoMovieModelPart[],
): IAutoMovieSuppliedModel.IGeometry {
  return {
    type: "supplied-model",
    id,
    source: {
      type: "asset",
      model: {
        name: null,
        origin: "generated",
        parts,
        body: null,
        materials: [],
        asset: null,
      },
    },
  };
}
