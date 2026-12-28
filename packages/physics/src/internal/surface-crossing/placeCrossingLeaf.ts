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
  function room(face: number): number {
    const side: number = face < 3 ? -1 : 1;
    const now: number = box[face]!;
    return before === null
      ? now
      : now + side * HELD_STEPS * Math.max(0, side * (now - before[face]!));
  }
  const wide = {
    minX: room(0),
    minY: room(1),
    minZ: room(2),
    maxX: room(3),
    maxY: room(4),
    maxZ: room(5),
  };
  if (leaf === null)
    return insertDynamicAabbLeaf(
      tree,
      wide.minX,
      wide.minY,
      wide.minZ,
      wide.maxX,
      wide.maxY,
      wide.maxZ,
      part,
    );
  const tight = {
    minX: box[0]!,
    minY: box[1]!,
    minZ: box[2]!,
    maxX: box[3]!,
    maxY: box[4]!,
    maxZ: box[5]!,
  };
  return updateDynamicAabbLeaf(tree, leaf, tight, wide);
}

/** Steps of a steady motion that a leaf holds, 1. */
const HELD_STEPS: number = 2;
