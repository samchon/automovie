import type { IClearanceSurface } from "./IClearanceSurface";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { encloseSurfaceTree } from "./encloseSurfaceTree";
import { packSurface } from "./packSurface";

/**
 * Lengthen the walls of a ground down to a height below their end.
 *
 * Only the lower corners of the walls lie at the end, so no other number of the tree
 * changes, and each box still holds what it held.
 */
export function sinkGroundFloor(
  { solid, tree }: IClearanceSurface,
  height: number,
): IClearanceSurface {
  const sunk: Float64Array = tree.slice();
  const nodes: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  const floor: number = tree[SURFACE_TREE_HEADER + 1]!;
  for (let at: number = SURFACE_TREE_HEADER +
    1; at < nodes; at += 8)
    if (
    tree[at] ===
    floor
  )
    sunk[at] = height;
  for (let at: number = nodes +
    1; at < tree.length; at += 3)
    if (
    tree[at] ===
    floor
  )
    sunk[at] = height;
  encloseSurfaceTree(sunk);
  return packSurface(solid, sunk);
}
