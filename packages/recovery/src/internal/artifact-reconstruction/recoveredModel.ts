import type {
  IAutoMovieModelPart,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";

/** Supply generated metre geometry without assigning a compiler content key. */
export function recoveredModel(
  id: string,
  file: string,
  parts: IAutoMovieModelPart[],
): IAutoMovieSuppliedModel.IGeometry {
  return {
    type: "supplied-model",
    id,
    location: { file, line: 1, column: 1 },
    source: {
      type: "asset",
      model: {
        name: null,
        origin: "generated",
        parts,
        skeleton: null,
        body: null,
        materials: [],
        asset: null,
      },
    },
  };
}
