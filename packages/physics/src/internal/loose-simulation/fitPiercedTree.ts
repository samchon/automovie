import type { IBoxTree } from "./IBoxTree";
import type { IPiercedCache } from "./IPiercedCache";
import { buildBoxTree } from "./buildBoxTree";
import { refitBoxTree } from "./refitBoxTree";
import { repairBoxTree } from "./repairBoxTree";

/** Fit the tree over the listed triangles to where their corners are, or build it if there is none yet. */
export function fitPiercedTree(
  cache: IPiercedCache,
  places: Float64Array,
): IBoxTree {
  const { sideVerts, around } = cache;
  for (let i: number = 0; 3 * i < sideVerts.length; ++i) {
    const a3: number = 3 * sideVerts[3 * i]!;
    const b3: number = 3 * sideVerts[3 * i + 1]!;
    const c3: number = 3 * sideVerts[3 * i + 2]!;
    const ax: number = places[a3]!;
    const ay: number = places[a3 + 1]!;
    const az: number = places[a3 + 2]!;
    const bx: number = places[b3]!;
    const by: number = places[b3 + 1]!;
    const bz: number = places[b3 + 2]!;
    const cx: number = places[c3]!;
    const cy: number = places[c3 + 1]!;
    const cz: number = places[c3 + 2]!;
    const box: number = 6 * i;
    around[box] = Math.min(ax, bx, cx);
    around[box + 1] = Math.min(ay, by, cy);
    around[box + 2] = Math.min(az, bz, cz);
    around[box + 3] = Math.max(ax, bx, cx);
    around[box + 4] = Math.max(ay, by, cy);
    around[box + 5] = Math.max(az, bz, cz);
  }
  if (cache.tree === null) cache.tree = buildBoxTree(around);
  else {
    refitBoxTree(cache.tree, around);
    repairBoxTree(cache.tree, around);
  }
  return cache.tree;
}
