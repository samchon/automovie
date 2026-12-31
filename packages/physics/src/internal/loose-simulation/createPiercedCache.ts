import type { IPiercedCache } from "./IPiercedCache";

/** Create an empty store for the triangles and edges that `listPierced` reads. */
export function createPiercedCache(): IPiercedCache {
  return {
    facets: null,
    edges: null,
    crosses: null,
    sideVerts: new Uint32Array(0),
    lineVerts: new Uint32Array(0),
    around: new Float64Array(0),
    along: new Float64Array(0),
    tree: null,
  };
}
