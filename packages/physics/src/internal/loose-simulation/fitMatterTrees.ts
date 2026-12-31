import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import { buildBoxTree } from "./buildBoxTree";
import { refitBoxTree } from "./refitBoxTree";
import { repairBoxTree } from "./repairBoxTree";

/**
 * Fit the trees over the triangles and edges of each asked matter to where its points are, and build those that are
 * not there yet. {@link bindMatters} lists what they hold.
 *
 * @param slack Metres by which each box is wider than the thickness of what it encloses.
 * @param asks Which matters to fit. Absent: all that have a partner.
 */
export function fitMatterTrees(
  { meshes, radii }: Pick<ILooseCase, "meshes" | "radii">,
  cache: ILooseMeshSpan["searchCache"],
  places: Float64Array,
  slack: number,
  asks: readonly boolean[] = cache.asks!,
): void {
  const { facets, edges } = meshes!;
  for (let m: number = 0; m < asks.length; ++m) {
    const ids = cache.matterFacetIds[m];
    if (!ids || !asks[m]) continue;
    const around = cache.matterFacetBoxes[m]!;
    const wide = cache.matterFacetWide[m]!;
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
    const existing = cache.matterFacetTrees[m];
    if (existing) {
      refitBoxTree(existing, around);
      repairBoxTree(existing, around);
    } else cache.matterFacetTrees[m] = buildBoxTree(around);
  }

  for (let m: number = 0; m < asks.length; ++m) {
    const ids = cache.matterEdgeIds[m];
    if (!ids || !asks[m]) continue;
    const along = cache.matterEdgeBoxes[m]!;
    const long = cache.matterEdgeLong[m]!;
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
    const existing = cache.matterEdgeTrees[m];
    if (existing) {
      refitBoxTree(existing, along);
      repairBoxTree(existing, along);
    } else cache.matterEdgeTrees[m] = buildBoxTree(along);
  }
}
