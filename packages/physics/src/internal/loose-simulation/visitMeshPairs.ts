import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { IBoxTree } from "./IBoxTree";
import type { ICloseCollector } from "./ICloseCollector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { meshFeaturesApart } from "./meshFeaturesApart";
import { nearestOnFacet } from "./nearestOnFacet";
import { nearestShares } from "./nearestShares";
import { refitBoxTree } from "./refitBoxTree";

/**
 * Search what of sheets, volumes and cords may meet while no point goes farther than some metres.
 *
 * Two cords are met elsewhere, and parts with a common point never. Points that a hold joins are one, so what lies
 * around them meets itself no more before the hold has closed than after it. Boxes find what may be near, and its distance
 * tells whether it is, so that each step reads only that.
 *
 * @param slack Those metres.
 * @param record Pair indices and drift bounds only when another step will reuse the search.
 * @returns The number of candidates before the close collector applies its own filters.
 */
export function visitMeshPairs(
  { meshes, matters, owners, cords, radii }: Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords" | "radii">,
  { crosses, searchCache }: Pick<ILooseMeshSpan, "crosses"> & Partial<Pick<ILooseMeshSpan, "searchCache">>,
  places: Float64Array,
  slack: number,
  firstClose?: ICloseCollector,
  record?: IMeshPairs,
): number {
  if (crosses.size === 0) return 0;
  const { facets, edges, points, joins } = meshes!;
  let count: number = 0;
  const facetCount: number = facets.length / 3;
  const edgeCount: number = edges.length / 2;
  const pointCount: number = points.length;
  const matterCount: number = matters.length;
  const cordCount: number = cords.length;
  /** For each matter, the sorted list of partner matters it may meet in `crosses`. */
  let partners: number[][];
  let asks: boolean[];
  function isOne(a: number, b: number): boolean {
    return a === b || (joins !== null && joins[a] === joins[b]);
  }
  const shares: Float64Array = new Float64Array(3);

  // Partition facets and edges by owner matter once per span (only for matters in `crosses`).
  let matterFacetIds: (Uint32Array | null)[];
  let matterFacetTrees: (IBoxTree | null)[];
  let matterFacetBoxes: (Float64Array | null)[];
  let matterFacetWide: (Float64Array | null)[];
  let matterEdgeIds: (Uint32Array | null)[];
  let matterEdgeTrees: (IBoxTree | null)[];
  let matterEdgeBoxes: (Float64Array | null)[];
  let matterEdgeLong: (Float64Array | null)[];
  if (
    searchCache &&
    searchCache.matterCount === matterCount &&
    searchCache.crosses === crosses &&
    searchCache.partners !== undefined &&
    searchCache.asks !== undefined
  ) {
    partners = searchCache.partners;
    asks = searchCache.asks;
    matterFacetIds = searchCache.matterFacetIds;
    matterFacetTrees = searchCache.matterFacetTrees;
    matterFacetBoxes = searchCache.matterFacetBoxes;
    matterFacetWide = searchCache.matterFacetWide;
    matterEdgeIds = searchCache.matterEdgeIds;
    matterEdgeTrees = searchCache.matterEdgeTrees;
    matterEdgeBoxes = searchCache.matterEdgeBoxes;
    matterEdgeLong = searchCache.matterEdgeLong;
  } else {
    partners = Array.from({ length: matterCount }, () => []);
    asks = Array.from({ length: matterCount }, () => false);
    for (const key of crosses.keys()) {
      const m1: number = Math.floor(key / matterCount);
      const m2: number = key - m1 * matterCount;
      if (m1 < 0 || m1 >= matterCount || m2 < Math.max(m1, cordCount) || m2 >= matterCount)
        continue;
      asks[m1] = true;
      asks[m2] = true;
      partners[m1]!.push(m2);
      if (m2 !== m1) partners[m2]!.push(m1);
    }
    for (let m: number = 0; m < matterCount; ++m)
      if (partners[m]!.length > 1) partners[m]!.sort((a, b) => a - b);
    const facetBuckets: number[][] = Array.from({ length: matterCount }, () => []);
    for (let f: number = 0; f < facetCount; ++f) {
      const m: number = owners[facets[3 * f]!]!;
      if (asks[m]) facetBuckets[m]!.push(f);
    }
    const edgeBuckets: number[][] = Array.from({ length: matterCount }, () => []);
    for (let e: number = 0; e < edgeCount; ++e) {
      const m: number = owners[edges[2 * e]!]!;
      if (asks[m]) edgeBuckets[m]!.push(e);
    }
    matterFacetIds = facetBuckets.map((list) =>
      list.length > 0 ? Uint32Array.from(list) : null,
    );
    matterFacetTrees = Array.from({ length: matterCount }, () => null);
    matterFacetBoxes = matterFacetIds.map((ids) =>
      ids ? new Float64Array(6 * ids.length) : null,
    );
    matterFacetWide = matterFacetIds.map((ids) =>
      ids ? new Float64Array(ids.length) : null,
    );
    matterEdgeIds = edgeBuckets.map((list) =>
      list.length > 0 ? Uint32Array.from(list) : null,
    );
    matterEdgeTrees = Array.from({ length: matterCount }, () => null);
    matterEdgeBoxes = matterEdgeIds.map((ids) =>
      ids ? new Float64Array(6 * ids.length) : null,
    );
    matterEdgeLong = matterEdgeIds.map((ids) =>
      ids ? new Float64Array(ids.length) : null,
    );
    if (searchCache) {
      searchCache.matterCount = matterCount;
      searchCache.crosses = crosses;
      searchCache.partners = partners;
      searchCache.asks = asks;
      searchCache.matterFacetIds = matterFacetIds;
      searchCache.matterFacetTrees = matterFacetTrees;
      searchCache.matterFacetBoxes = matterFacetBoxes;
      searchCache.matterFacetWide = matterFacetWide;
      searchCache.matterEdgeIds = matterEdgeIds;
      searchCache.matterEdgeTrees = matterEdgeTrees;
      searchCache.matterEdgeBoxes = matterEdgeBoxes;
      searchCache.matterEdgeLong = matterEdgeLong;
    }
  }

  // Build or refit one facet AABB tree per active matter (skipping inactive matters completely).
  for (let m: number = cordCount; m < matterCount; ++m) {
    const ids = matterFacetIds[m];
    if (!ids || !asks[m]) continue;
    const around = matterFacetBoxes[m]!;
    const wide = matterFacetWide[m]!;
    for (let local: number = 0; local < ids.length; ++local) {
      const f: number = ids[local]!;
      const p0: number = facets[3 * f]!;
      const p1: number = facets[3 * f + 1]!;
      const p2: number = facets[3 * f + 2]!;
      const w: number = upperSum(Math.max(radii[p0]!, radii[p1]!, radii[p2]!), slack);
      wide[local] = w;
      const i0: number = 3 * p0;
      const i1: number = 3 * p1;
      const i2: number = 3 * p2;
      const b: number = 6 * local;
      around[b] = lowerSum(Math.min(places[i0]!, places[i1]!, places[i2]!), -w);
      around[b + 1] = lowerSum(Math.min(places[i0 + 1]!, places[i1 + 1]!, places[i2 + 1]!), -w);
      around[b + 2] = lowerSum(Math.min(places[i0 + 2]!, places[i1 + 2]!, places[i2 + 2]!), -w);
      around[b + 3] = upperSum(Math.max(places[i0]!, places[i1]!, places[i2]!), w);
      around[b + 4] = upperSum(Math.max(places[i0 + 1]!, places[i1 + 1]!, places[i2 + 1]!), w);
      around[b + 5] = upperSum(Math.max(places[i0 + 2]!, places[i1 + 2]!, places[i2 + 2]!), w);
    }
    const existing = matterFacetTrees[m];
    if (existing) refitBoxTree(existing, around);
    else matterFacetTrees[m] = buildBoxTree(around);
  }

  const spots: Float64Array =
    searchCache && searchCache.pointBoxes.length === 6 * pointCount
      ? searchCache.pointBoxes
      : new Float64Array(6 * pointCount);
  for (let at: number = 0; at < pointCount; ++at) {
    const point: number = points[at]!;
    const m1: number = owners[point]!;
    if (!asks[m1]) continue;
    const w: number = upperSum(radii[point]!, slack);
    const px: number = places[3 * point]!;
    const py: number = places[3 * point + 1]!;
    const pz: number = places[3 * point + 2]!;
    const b: number = 6 * at;
    spots[b] = lowerSum(px, -w);
    spots[b + 1] = lowerSum(py, -w);
    spots[b + 2] = lowerSum(pz, -w);
    spots[b + 3] = upperSum(px, w);
    spots[b + 4] = upperSum(py, w);
    spots[b + 5] = upperSum(pz, w);
    const targetMatters = partners[m1]!;
    for (let k: number = 0; k < targetMatters.length; ++k) {
      const m2: number = targetMatters[k]!;
      const tree = matterFacetTrees[m2];
      if (!tree) continue;
      const ids = matterFacetIds[m2]!;
      const around = matterFacetBoxes[m2]!;
      const wide = matterFacetWide[m2]!;
      for (const local of findBoxes(tree, around, spots, at)) {
        const facet: number = ids[local]!;
        const f0: number = facets[3 * facet]!;
        if (
          isOne(f0, point) ||
          isOne(facets[3 * facet + 1]!, point) ||
          isOne(facets[3 * facet + 2]!, point)
        )
          continue;
        const reach: number = upperSum(w, wide[local]!);
        const distSq: number = nearestOnFacet(
          places,
          point,
          facets,
          facet,
          shares,
        );
        if (distSq <= reach * reach || !meshFeaturesApart(
          places, point, f0, facets[3 * facet + 1]!, facets[3 * facet + 2]!, true, shares, reach,
        )) {
          ++count;
          record?.corners.push(point, facet);
          record?.cornerGaps?.push(boxGap(spots, at, around, local, slack));
          if (firstClose !== undefined)
            firstClose.addCorner(point, facet, distSq, shares);
        }
      }
    }
  }

  // Build or refit one edge AABB tree per active matter.
  for (let m: number = 0; m < matterCount; ++m) {
    const ids = matterEdgeIds[m];
    if (!ids || !asks[m]) continue;
    const along = matterEdgeBoxes[m]!;
    const long = matterEdgeLong[m]!;
    for (let local: number = 0; local < ids.length; ++local) {
      const e: number = ids[local]!;
      const a: number = edges[2 * e]!;
      const bPt: number = edges[2 * e + 1]!;
      const ia: number = 3 * a;
      const ib: number = 3 * bPt;
      // A folded edge has no direction until it opens. Keep its pairs through the box search.
      const folded: boolean = places[ia] === places[ib] &&
        places[ia + 1] === places[ib + 1] &&
        places[ia + 2] === places[ib + 2];
      const w: number = folded
        ? Infinity
        : upperSum(Math.max(radii[a]!, radii[bPt]!), slack);
      long[local] = w;
      const boxAt: number = 6 * local;
      along[boxAt] = lowerSum(Math.min(places[ia]!, places[ib]!), -w);
      along[boxAt + 1] = lowerSum(Math.min(places[ia + 1]!, places[ib + 1]!), -w);
      along[boxAt + 2] = lowerSum(Math.min(places[ia + 2]!, places[ib + 2]!), -w);
      along[boxAt + 3] = upperSum(Math.max(places[ia]!, places[ib]!), w);
      along[boxAt + 4] = upperSum(Math.max(places[ia + 1]!, places[ib + 1]!), w);
      along[boxAt + 5] = upperSum(Math.max(places[ia + 2]!, places[ib + 2]!), w);
    }
    const existing = matterEdgeTrees[m];
    if (existing) refitBoxTree(existing, along);
    else matterEdgeTrees[m] = buildBoxTree(along);
  }

  for (let m1: number = 0; m1 < matterCount; ++m1) {
    const ids1 = matterEdgeIds[m1];
    if (!ids1 || !asks[m1]) continue;
    const along1 = matterEdgeBoxes[m1]!;
    const long1 = matterEdgeLong[m1]!;
    const targetMatters = partners[m1]!;
    for (let local1: number = 0; local1 < ids1.length; ++local1) {
      const edge: number = ids1[local1]!;
      const a: number = edges[2 * edge]!;
      const bPt: number = edges[2 * edge + 1]!;
      const longEdge: number = long1[local1]!;
      for (let k: number = 0; k < targetMatters.length; ++k) {
        const m2: number = targetMatters[k]!;
        if (m2 < m1 || m2 < cordCount) continue;
        const tree2 = matterEdgeTrees[m2];
        if (!tree2) continue;
        const ids2 = matterEdgeIds[m2]!;
        const along2 = matterEdgeBoxes[m2]!;
        const long2 = matterEdgeLong[m2]!;
        const same: boolean = m1 === m2;
        for (const local2 of findBoxes(tree2, along2, along1, local1, same ? local1 + 1 : 0)) {
          const other: number = ids2[local2]!;
          const c: number = edges[2 * other]!;
          const d: number = edges[2 * other + 1]!;
          if (
            isOne(a, c) ||
            isOne(a, d) ||
            isOne(bPt, c) ||
            isOne(bPt, d)
          )
            continue;
          const reach: number = upperSum(longEdge, long2[local2]!);
          const firstEdge: number = edge < other ? edge : other;
          const secondEdge: number = edge < other ? other : edge;
          if (reach === Infinity) {
            ++count;
            record?.edges.push(firstEdge, secondEdge);
            record?.edgeGaps?.push(-Infinity);
            if (firstClose !== undefined) {
              const distSq: number = nearestShares(
                places,
                edges[2 * firstEdge]!,
                edges[2 * firstEdge + 1]!,
                edges[2 * secondEdge]!,
                edges[2 * secondEdge + 1]!,
                shares,
              );
              firstClose.addEdge(firstEdge, secondEdge, distSq, shares);
            }
          } else {
            const distSq: number = nearestShares(
              places,
              edges[2 * firstEdge]!,
              edges[2 * firstEdge + 1]!,
              edges[2 * secondEdge]!,
              edges[2 * secondEdge + 1]!,
              shares,
            );
            if (distSq <= reach * reach || !meshFeaturesApart(
              places, edges[2 * firstEdge]!, edges[2 * firstEdge + 1]!,
              edges[2 * secondEdge]!, edges[2 * secondEdge + 1]!, false, shares, reach,
            )) {
              ++count;
              record?.edges.push(firstEdge, secondEdge);
              record?.edgeGaps?.push(boxGap(along1, local1, along2, local2, slack));
              if (firstClose !== undefined)
                firstClose.addEdge(firstEdge, secondEdge, distSq, shares);
            }
          }
        }
      }
    }
  }
  return count;
}

interface IMeshPairs {
  readonly corners: number[];
  readonly edges: number[];
  readonly cornerGaps?: number[];
  readonly edgeGaps?: number[];
}

/**
 * The largest axis separation of the two boxes bounds the distance from below.
 * Remove only the two search margins, leaving both original radii even after thinning.
 * The boxes were expanded upward, so restoring exactly two margins still gives a lower bound.
 */
function boxGap(
  a: Float64Array,
  first: number,
  b: Float64Array,
  second: number,
  slack: number,
): number {
  let gap: number = -Infinity;
  if (!Number.isFinite(slack)) return -Infinity;
  for (let axis: number = 0; axis < 3; ++axis) {
    const i = 6 * first + axis;
    const j = 6 * second + axis;
    gap = Math.max(gap, lowerSum(a[i]!, -b[j + 3]!), lowerSum(b[j]!, -a[i + 3]!));
  }
  return lowerSum(lowerSum(gap, slack), slack);
}
