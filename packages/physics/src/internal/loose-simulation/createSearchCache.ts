import type { ILooseMeshSpan } from "./ILooseMeshSpan";

/**
 * Create an empty store for the trees over the triangles and edges of each matter.
 *
 * @param points Count of the points that something may touch.
 */
export function createSearchCache(points: number): ILooseMeshSpan["searchCache"] {
  return {
    facetTree: null,
    edgeTree: null,
    facetBoxes: new Float64Array(0),
    edgeBoxes: new Float64Array(0),
    pointBoxes: new Float64Array(6 * points),
    matterCount: -1,
    matterFacetIds: [],
    matterFacetTrees: [],
    matterFacetBoxes: [],
    matterFacetWide: [],
    matterEdgeIds: [],
    matterEdgeTrees: [],
    matterEdgeBoxes: [],
    matterEdgeLong: [],
  };
}
