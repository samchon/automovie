import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import { insertDynamicAabbLeaf } from "./insertDynamicAabbLeaf";
import { updateDynamicAabbLeaf } from "./updateDynamicAabbLeaf";

/**
 * Put the box of a part that moved into the tree, with room to move on alike.
 *
 * Each face is carried on by twice its last way where it went outward, so a leaf stays for
 * further steps of a steady motion, whatever its size. The boxes themselves are compared after
 * the tree was asked, so the room changes how often the tree is rebuilt and never what is found.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): a leaf widened along its
 *   movement
 *
 * @param leaf The leaf that it has, or `null`.
 * @param box Its least and greatest corner now.
 * @param before The same one step earlier, or `null` when it had none.
 * @returns Its leaf from now on.
 */
export function placeCrossingLeaf(
  tree: IDynamicAabbTree,
  leaf: IDynamicAabbNode | null,
  part: number,
  box: Float64Array,
  before: Float64Array | null,
): IDynamicAabbNode {
  const b0: number = box[0]!;
  const b1: number = box[1]!;
  const b2: number = box[2]!;
  const b3: number = box[3]!;
  const b4: number = box[4]!;
  const b5: number = box[5]!;
  if (leaf === null)
    return insertDynamicAabbLeaf(tree, b0, b1, b2, b3, b4, b5, part);
  tree.tight ??= { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  const tight = tree.tight;
  tight.minX = b0;
  tight.minY = b1;
  tight.minZ = b2;
  tight.maxX = b3;
  tight.maxY = b4;
  tight.maxZ = b5;
  return updateDynamicAabbLeaf(tree, leaf, tight, before);
}
