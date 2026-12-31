import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { IPiercedCache } from "./IPiercedCache";

/**
 * List the triangles and edges of all matters that are asked for. Crosses between the same matters keep the lists and
 * their tree, and other meshes or matters make them anew.
 *
 * @param cache It is written.
 */
export function bindPierced(
  { meshes, owners }: Pick<ILooseCase, "meshes" | "owners">,
  crosses: ReadonlyMap<number, ILooseCross>,
  cache: IPiercedCache,
): void {
  const { facets, edges } = meshes!;
  const stays: boolean = cache.facets === facets && cache.edges === edges;
  if (stays && cache.crosses === crosses) return;
  const asked: Set<number> = new Set();
  for (const { first, second } of crosses.values()) {
    asked.add(first);
    asked.add(second);
  }
  cache.crosses = crosses;
  const before: ReadonlySet<number> | undefined = cache.asked;
  if (
    stays &&
    before !== undefined &&
    before.size === asked.size &&
    [...asked].every((matter) => before.has(matter))
  )
    return;
  cache.facets = facets;
  cache.edges = edges;
  cache.asked = asked;
  cache.sideVerts = filterFlat(facets, 3, owners, asked);
  cache.lineVerts = filterFlat(edges, 2, owners, asked);
  cache.around = new Float64Array(2 * cache.sideVerts.length);
  cache.along = new Float64Array(3 * cache.lineVerts.length);
  cache.tree = null;
}

/** Collect elements of `width` indices whose owner is in `asked` into a flat typed array. */
function filterFlat(
  all: Uint32Array,
  width: number,
  owners: readonly number[],
  asked: ReadonlySet<number>,
): Uint32Array {
  let kept: number = 0;
  for (let i: number = 0; i < all.length; i += width)
    if (asked.has(owners[all[i]!]!)) ++kept;
  const out: Uint32Array = new Uint32Array(kept * width);
  let at: number = 0;
  for (let i: number = 0; i < all.length; i += width) {
    if (!asked.has(owners[all[i]!]!)) continue;
    for (let k: number = 0; k < width; ++k) out[at++] = all[i + k]!;
  }
  return out;
}
