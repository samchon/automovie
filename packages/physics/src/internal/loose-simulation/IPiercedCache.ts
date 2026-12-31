import type { IBoxTree } from "./IBoxTree";
import type { ILooseCross } from "./ILooseCross";

/** Reusable topology, box arrays, and refittable facet tree for `listPierced`. All spans of a request share it. */
export interface IPiercedCache {
  facets: Uint32Array | null;
  edges: Uint32Array | null;
  crosses: ReadonlyMap<number, ILooseCross> | null;

  /** The matters whose triangles and edges are listed. */
  asked?: ReadonlySet<number>;
  sideVerts: Uint32Array;
  lineVerts: Uint32Array;
  around: Float64Array;
  along: Float64Array;
  tree: IBoxTree | null;
}
