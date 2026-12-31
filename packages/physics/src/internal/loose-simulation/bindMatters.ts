import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";

/**
 * Tell the kept trees which matters may meet each other, and list the triangles and edges of those that had no list yet.
 *
 * Lists and trees of matters that no longer meet anything stay, since a later span may ask for them again.
 *
 * @param cache It is written. The same crosses asked again change nothing.
 */
export function bindMatters(
  { meshes, matters, owners, cords }: Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords">,
  crosses: ReadonlyMap<number, ILooseCross>,
  cache: ILooseMeshSpan["searchCache"],
): void {
  const matterCount: number = matters.length;
  if (cache.matterCount !== matterCount) {
    cache.matterCount = matterCount;
    cache.matterFacetIds = Array.from({ length: matterCount }, () => null);
    cache.matterFacetTrees = Array.from({ length: matterCount }, () => null);
    cache.matterFacetBoxes = Array.from({ length: matterCount }, () => null);
    cache.matterFacetWide = Array.from({ length: matterCount }, () => null);
    cache.matterEdgeIds = Array.from({ length: matterCount }, () => null);
    cache.matterEdgeTrees = Array.from({ length: matterCount }, () => null);
    cache.matterEdgeBoxes = Array.from({ length: matterCount }, () => null);
    cache.matterEdgeLong = Array.from({ length: matterCount }, () => null);
  } else if (
    cache.crosses === crosses &&
    cache.partners !== undefined &&
    cache.asks !== undefined
  )
    return;
  const partners: number[][] = Array.from({ length: matterCount }, () => []);
  const asks: boolean[] = Array.from({ length: matterCount }, () => false);
  for (const key of crosses.keys()) {
    const m1: number = Math.floor(key / matterCount);
    const m2: number = key - m1 * matterCount;
    if (m1 < 0 || m1 >= matterCount || m2 < Math.max(m1, cords.length) || m2 >= matterCount)
      continue;
    asks[m1] = true;
    asks[m2] = true;
    partners[m1]!.push(m2);
    if (m2 !== m1) partners[m2]!.push(m1);
  }
  for (const own of partners)
    if (own.length > 1) own.sort((a, b) => a - b);
  cache.crosses = crosses;
  cache.partners = partners;
  cache.asks = asks;

  // Matters that reach one another through partners share a group.
  const groups: Int32Array = new Int32Array(matterCount).fill(-1);
  const open: number[] = [];
  let next: number = 0;
  for (let first: number = 0; first < matterCount; ++first) {
    if (groups[first] !== -1) continue;
    groups[first] = next;
    open.push(first);
    while (open.length > 0)
      for (const other of partners[open.pop()!]!) {
        if (groups[other] !== -1) continue;
        groups[other] = next;
        open.push(other);
      }
    ++next;
  }
  cache.groups = groups;

  // Every matter has edges, so one without a list of them was not asked for before.
  const lacks: readonly boolean[] = asks.map((asked, matter) => asked && !cache.matterEdgeIds[matter]);
  if (!lacks.includes(true)) return;
  const { facets, edges } = meshes!;
  const facetLists: readonly number[][] = listOwn(facets, 3, owners, lacks);
  const edgeLists: readonly number[][] = listOwn(edges, 2, owners, lacks);
  for (let matter: number = 0; matter < matterCount; ++matter) {
    const sides: readonly number[] = facetLists[matter]!;
    const lines: readonly number[] = edgeLists[matter]!;
    if (sides.length > 0) {
      cache.matterFacetIds[matter] = Uint32Array.from(sides);
      cache.matterFacetBoxes[matter] = new Float64Array(6 * sides.length);
      cache.matterFacetWide[matter] = new Float64Array(sides.length);
    }
    if (lines.length > 0) {
      cache.matterEdgeIds[matter] = Uint32Array.from(lines);
      cache.matterEdgeBoxes[matter] = new Float64Array(6 * lines.length);
      cache.matterEdgeLong[matter] = new Float64Array(lines.length);
    }
  }
}

/** List the numbers of all triangles or edges by their matter, only for the asked ones. */
function listOwn(
  all: Uint32Array,
  width: number,
  owners: readonly number[],
  asked: readonly boolean[],
): readonly number[][] {
  const lists: number[][] = asked.map(() => []);
  for (let number: number = 0; width * number < all.length; ++number) {
    const matter: number = owners[all[width * number]!]!;
    if (asked[matter]) lists[matter]!.push(number);
  }
  return lists;
}
