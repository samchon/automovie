import type { IBoxTree } from "./IBoxTree";

/** Span-scoped reusable volume tetrahedron boxes and refittable trees for `listSunken`. */
export interface ISunkenCache {
  readonly trees: Map<number, {
    cells: Uint32Array;
    around: Float64Array;
    tree: IBoxTree | null;
  }>;
  spots: Float64Array;
}
