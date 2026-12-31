import type { IBoxTree } from "./IBoxTree";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { buildBoxTree } from "./buildBoxTree";
import { refitBoxTree } from "./refitBoxTree";
import { repairBoxTree } from "./repairBoxTree";

/**
 * Fit a kept tree to where its boxes are now, or build it if there is none yet.
 *
 * @param cache Where the tree is kept. It is written.
 * @param boxes Always those of the same things, in the same order.
 */
export function fitBoxTree(
  cache: { tree: IBoxTree | null },
  boxes: Float64Array,
  storage?: ILooseWorkspace,
): IBoxTree {
  if (cache.tree === null) cache.tree = buildBoxTree(boxes, storage);
  else {
    refitBoxTree(cache.tree, boxes, undefined, storage?.work);
    repairBoxTree(cache.tree, boxes, storage);
  }
  return cache.tree;
}
