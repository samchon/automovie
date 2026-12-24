import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";
import type { prepareGarmentTube } from "./prepareGarmentTube";

/** A garment while its pieces are wrapped, in the garment's frame. */
export interface IGarmentWrap {
  readonly topology: IAutoMovieGarmentTopology;
  readonly placements: IAutoMovieGarmentCut["placements"];
  readonly folds: IAutoMovieGarmentCut["folds"];

  /** The body first, then the garments worn on it. */
  readonly meshes: readonly { positions: Float64Array; indices: ArrayLike<number> }[];
  readonly joint: Parameters<typeof prepareGarmentTube>[0]["joint"];

  /** Metres that a point of a piece starts before its place, where one front lies on the other. */
  readonly lap: (panel: string, x: number, y: number) => number;

  /** Place of each draw vertex, null until its piece is wrapped. */
  readonly points: (GarmentPoint | null)[];

  /** Lane of each wrapped vertex on its section, and its level on its tube. */
  readonly lanes: Float64Array;
  readonly levels: Float64Array;
}
