import type { IBoxTree } from "./IBoxTree";
import type { ILooseCross } from "./ILooseCross";

/** Span-scoped reusable topology, box arrays, and refittable facet tree for `listPierced`. */
export interface IPiercedCache {
  facets: Uint32Array | null;
  edges: Uint32Array | null;
  crosses: ReadonlyMap<number, ILooseCross> | null;
  sideVerts: Uint32Array;
  lineVerts: Uint32Array;
  around: Float64Array;
  along: Float64Array;
  tree: IBoxTree | null;
}
