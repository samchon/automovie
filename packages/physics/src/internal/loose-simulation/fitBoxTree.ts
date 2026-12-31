import type { IBoxTree } from "./IBoxTree";
import { buildBoxTree } from "./buildBoxTree";
import { refitBoxTree } from "./refitBoxTree";

/**
 * Fit a kept tree to where its boxes are now, or build it if there is none yet.
 *
 * @param cache Where the tree is kept. It is written.
 * @param boxes Always those of the same things, in the same order.
 */
export function fitBoxTree(
  cache: { tree: IBoxTree | null },
  boxes: Float64Array,
): IBoxTree {
  if (cache.tree === null) cache.tree = buildBoxTree(boxes);
  else refitBoxTree(cache.tree, boxes);
  return cache.tree;
}
