import type { IBoxTree } from "./IBoxTree";
import type { ICloseCollector } from "./ICloseCollector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseWatch } from "./ILooseWatch";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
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
 * @param firstClose Optional streaming close collector evaluated on the same `places` to avoid
 *   re-running `nearestOnFacet` / `nearestShares` immediately after building a fresh watch.
 * @reference Verlet, Computer experiments on classical fluids I, Physical Review 159, 1967: a list of what is near
 *   that serves for several steps.
 */
export function searchMeshes(
  { meshes, matters, owners, cords, radii }: Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords" | "radii">,
  { crosses, searchCache }: Pick<ILooseMeshSpan, "crosses"> & Partial<Pick<ILooseMeshSpan, "searchCache">>,
  places: Float64Array,
  slack: number,
  firstClose?: ICloseCollector,
  ops?: {
    readonly nearestOnFacet?: typeof nearestOnFacet;
    readonly nearestShares?: typeof nearestShares;
  },
): Omit<ILooseWatch, "room"> {
  const readFacet = ops?.nearestOnFacet ?? nearestOnFacet;
  const readShares = ops?.nearestShares ?? nearestShares;
  const { facets, edges, points, joins } = meshes!;
  const found: Omit<ILooseWatch, "room"> = {
    places: places.slice(),
    slack,
    corners: new Uint32Array(0),
    edges: new Uint32Array(0),
  };
  if (crosses.size === 0) return found;
  const facetCount: number = facets.length / 3;
  const edgeCount: number = edges.length / 2;
  const pointCount: number = points.length;
  const matterCount: number = matters.length;
  const cordCount: number = cords.length;
  function meets(a: number, b: number): boolean {
    const oa: number = owners[a]!;
    const ob: number = owners[b]!;
    const first: number = oa < ob ? oa : ob;
    const second: number = oa < ob ? ob : oa;
    return second >= cordCount && crosses.has(first * matterCount + second);
  }
  /** Whether each matter may meet any other one or itself. What meets nothing asks for nothing. */
  const asks: boolean[] = matters.map((_, own) =>
    matters.some((_other, other) => Math.max(own, other) >= cordCount && crosses.has(Math.min(own, other) * matterCount + Math.max(own, other))));
  function isOne(a: number, b: number): boolean {
    return a === b || (joins !== null && joins[a] === joins[b]);
  }
  const shares: Float64Array = new Float64Array(3);
  const wide: Float64Array = new Float64Array(facetCount);
  const around: Float64Array =
    searchCache && searchCache.facetBoxes.length === 6 * facetCount
      ? searchCache.facetBoxes
      : new Float64Array(6 * facetCount);
  for (let f: number = 0; f < facetCount; ++f) {
    const p0: number = facets[3 * f]!;
    const p1: number = facets[3 * f + 1]!;
    const p2: number = facets[3 * f + 2]!;
    const w: number = Math.max(radii[p0]!, radii[p1]!, radii[p2]!) + slack;
    wide[f] = w;
    const i0: number = 3 * p0;
    const i1: number = 3 * p1;
    const i2: number = 3 * p2;
    const b: number = 6 * f;
    around[b] = Math.min(places[i0]!, places[i1]!, places[i2]!) - w;
    around[b + 1] = Math.min(places[i0 + 1]!, places[i1 + 1]!, places[i2 + 1]!) - w;
    around[b + 2] = Math.min(places[i0 + 2]!, places[i1 + 2]!, places[i2 + 2]!) - w;
    around[b + 3] = Math.max(places[i0]!, places[i1]!, places[i2]!) + w;
    around[b + 4] = Math.max(places[i0 + 1]!, places[i1 + 1]!, places[i2 + 1]!) + w;
    around[b + 5] = Math.max(places[i0 + 2]!, places[i1 + 2]!, places[i2 + 2]!) + w;
  }
  const spots: Float64Array =
    searchCache && searchCache.pointBoxes.length === 6 * pointCount
      ? searchCache.pointBoxes
      : new Float64Array(6 * pointCount);
  for (let at: number = 0; at < pointCount; ++at) {
    const p: number = points[at]!;
    const w: number = radii[p]! + slack;
    const px: number = places[3 * p]!;
    const py: number = places[3 * p + 1]!;
    const pz: number = places[3 * p + 2]!;
    const b: number = 6 * at;
    spots[b] = px - w;
    spots[b + 1] = py - w;
    spots[b + 2] = pz - w;
    spots[b + 3] = px + w;
    spots[b + 4] = py + w;
    spots[b + 5] = pz + w;
  }
  let tree: IBoxTree;
  if (searchCache?.facetTree) {
    tree = searchCache.facetTree;
    refitBoxTree(tree, around);
  } else {
    tree = buildBoxTree(around);
    if (searchCache) searchCache.facetTree = tree;
  }
  const corners: number[] = [];
  for (let at: number = 0; at < pointCount; ++at) {
    const point: number = points[at]!;
    if (!asks[owners[point]!]) continue;
    const pointReachBase: number = radii[point]! + slack;
    for (const facet of findBoxes(tree, around, spots, at)) {
      const f0: number = facets[3 * facet]!;
      if (
        isOne(f0, point) ||
        isOne(facets[3 * facet + 1]!, point) ||
        isOne(facets[3 * facet + 2]!, point) ||
        !meets(point, f0)
      )
        continue;
      const reach: number = pointReachBase + wide[facet]!;
      const distSq: number = readFacet(places, point, facets, facet, shares);
      if (distSq <= reach * reach) {
        corners.push(point, facet);
        if (firstClose !== undefined) firstClose.addCorner(point, facet, distSq, shares);
      }
    }
  }
  const long: Float64Array = new Float64Array(edgeCount);
  const along: Float64Array =
    searchCache && searchCache.edgeBoxes.length === 6 * edgeCount
      ? searchCache.edgeBoxes
      : new Float64Array(6 * edgeCount);
  for (let e: number = 0; e < edgeCount; ++e) {
    const a: number = edges[2 * e]!;
    const bPt: number = edges[2 * e + 1]!;
    const ia: number = 3 * a;
    const ib: number = 3 * bPt;
    // A folded edge has no direction until it opens. Keep its pairs through the box search.
    const folded: boolean = places[ia] === places[ib] &&
      places[ia + 1] === places[ib + 1] &&
      places[ia + 2] === places[ib + 2];
    const w: number = folded ? Infinity : Math.max(radii[a]!, radii[bPt]!) + slack;
    long[e] = w;
    const boxAt: number = 6 * e;
    along[boxAt] = Math.min(places[ia]!, places[ib]!) - w;
    along[boxAt + 1] = Math.min(places[ia + 1]!, places[ib + 1]!) - w;
    along[boxAt + 2] = Math.min(places[ia + 2]!, places[ib + 2]!) - w;
    along[boxAt + 3] = Math.max(places[ia]!, places[ib]!) + w;
    along[boxAt + 4] = Math.max(places[ia + 1]!, places[ib + 1]!) + w;
    along[boxAt + 5] = Math.max(places[ia + 2]!, places[ib + 2]!) + w;
  }
  let rows: IBoxTree;
  if (searchCache?.edgeTree) {
    rows = searchCache.edgeTree;
    refitBoxTree(rows, along);
  } else {
    rows = buildBoxTree(along);
    if (searchCache) searchCache.edgeTree = rows;
  }
  const pairs: number[] = [];
  for (let edge: number = 0; edge < edgeCount; ++edge) {
    const a: number = edges[2 * edge]!;
    if (!asks[owners[a]!]) continue;
    const bPt: number = edges[2 * edge + 1]!;
    const longEdge: number = long[edge]!;
    for (const other of findBoxes(rows, along, along, edge, edge + 1)) {
      const c: number = edges[2 * other]!;
      const d: number = edges[2 * other + 1]!;
      if (isOne(a, c) || isOne(a, d) || isOne(bPt, c) || isOne(bPt, d) || !meets(a, c)) continue;
      const reach: number = longEdge + long[other]!;
      if (reach === Infinity) {
        pairs.push(edge, other);
        if (firstClose !== undefined) {
          const distSq: number = readShares(places, a, bPt, c, d, shares);
          firstClose.addEdge(edge, other, distSq, shares);
        }
      } else {
        const distSq: number = readShares(places, a, bPt, c, d, shares);
        if (distSq <= reach * reach) {
          pairs.push(edge, other);
          if (firstClose !== undefined) firstClose.addEdge(edge, other, distSq, shares);
        }
      }
    }
  }
  return {
    ...found,
    corners: Uint32Array.from(corners),
    edges: Uint32Array.from(pairs),
  };
}
