import type { IBoxTree } from "./IBoxTree";

/** Reusable volume tetrahedron boxes and refittable trees for `listSunken`. All spans of a request share them. */
export interface ISunkenCache {
  readonly trees: Map<number, {
    cells: Uint32Array;
    around: Float64Array;
    tree: IBoxTree | null;
  }>;
  spots: Float64Array;
}
