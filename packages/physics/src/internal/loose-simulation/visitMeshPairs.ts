import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { ICloseCollector } from "./ICloseCollector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import { bindMatters } from "./bindMatters";
import { createSearchCache } from "./createSearchCache";
import { findBoxes } from "./findBoxes";
import { fitMatterTrees } from "./fitMatterTrees";
import { meshFeaturesApart } from "./meshFeaturesApart";
import { nearestOnFacet } from "./nearestOnFacet";
import { nearestShares } from "./nearestShares";

/**
 * Search what of sheets, volumes and cords may meet while no point goes farther than some metres.
 *
 * Two cords are met elsewhere, and parts with a common point never. Points that a hold joins are one, so what lies
 * around them meets itself no more before the hold has closed than after it. Boxes find what may be near, and its distance
 * tells whether it is, so that each step reads only that.
 *
 * @param slack Those metres.
 * @param record Pair indices and drift bounds only when another step will reuse the search.
 * @param only Matters to search, whole groups of them. Absent: all that have a partner.
 * @returns The number of candidates before the close collector applies its own filters.
 */
export function visitMeshPairs(
  { meshes, matters, owners, cords, radii, work }: Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords" | "radii" | "work">,
  { crosses, searchCache }: Pick<ILooseMeshSpan, "crosses"> & Partial<Pick<ILooseMeshSpan, "searchCache">>,
  places: Float64Array,
  slack: number,
  firstClose?: ICloseCollector,
  record?: IMeshPairs,
  only?: readonly boolean[],
): number {
  if (crosses.size === 0) return 0;
  const { facets, edges, points, joins } = meshes!;
  let count: number = 0;
  const pointCount: number = points.length;
  const matterCount: number = matters.length;
  const cordCount: number = cords.length;
  function isOne(a: number, b: number): boolean {
    return a === b || (joins !== null && joins[a] === joins[b]);
  }
  const shares: Float64Array = new Float64Array(3);
  const candidates: number[] = [];

  const trees: ILooseMeshSpan["searchCache"] = searchCache ?? createSearchCache(pointCount);
  bindMatters({ meshes, matters, owners, cords }, crosses, trees);
  fitMatterTrees({ meshes, radii }, trees, places, slack, only);
  const {
    matterFacetIds, matterFacetTrees, matterFacetBoxes, matterFacetWide,
    matterEdgeIds, matterEdgeTrees, matterEdgeBoxes, matterEdgeLong,
  } = trees;
  /** For each matter, the sorted list of partner matters it may meet in `crosses`. */
  const partners: readonly (readonly number[])[] = trees.partners!;
  const asks: readonly boolean[] = only ?? trees.asks!;

  const spots: Float64Array = trees.pointBoxes.length === 6 * pointCount
    ? trees.pointBoxes
    : new Float64Array(6 * pointCount);
  work?.debit("operations", pointCount);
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
      for (const local of findBoxes(tree, around, spots, at, 0, undefined, undefined, candidates)) {
        work?.debit("operations");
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

  for (let m1: number = 0; m1 < matterCount; ++m1) {
    const ids1 = matterEdgeIds[m1];
    if (!ids1 || !asks[m1]) continue;
    const along1 = matterEdgeBoxes[m1]!;
    const long1 = matterEdgeLong[m1]!;
    const targetMatters = partners[m1]!;
    work?.debit("operations", ids1.length);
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
        for (const local2 of findBoxes(tree2, along2, along1, local1, same ? local1 + 1 : 0, undefined, undefined, candidates)) {
          work?.debit("operations");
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
  // A margin that overflowed leaves no lower bound.
  if (slack === Infinity) return -Infinity;
  for (let axis: number = 0; axis < 3; ++axis) {
    const i = 6 * first + axis;
    const j = 6 * second + axis;
    gap = Math.max(gap, lowerSum(a[i]!, -b[j + 3]!), lowerSum(b[j]!, -a[i + 3]!));
  }
  return lowerSum(lowerSum(gap, slack), slack);
}
