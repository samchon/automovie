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
  const minX: number = before === null ? b0 : b0 - HELD_STEPS * Math.max(0, before[0]! - b0);
  const minY: number = before === null ? b1 : b1 - HELD_STEPS * Math.max(0, before[1]! - b1);
  const minZ: number = before === null ? b2 : b2 - HELD_STEPS * Math.max(0, before[2]! - b2);
  const maxX: number = before === null ? b3 : b3 + HELD_STEPS * Math.max(0, b3 - before[3]!);
  const maxY: number = before === null ? b4 : b4 + HELD_STEPS * Math.max(0, b4 - before[4]!);
  const maxZ: number = before === null ? b5 : b5 + HELD_STEPS * Math.max(0, b5 - before[5]!);
  if (leaf === null)
    return insertDynamicAabbLeaf(tree, minX, minY, minZ, maxX, maxY, maxZ, part);
  TIGHT_SCRATCH.minX = b0;
  TIGHT_SCRATCH.minY = b1;
  TIGHT_SCRATCH.minZ = b2;
  TIGHT_SCRATCH.maxX = b3;
  TIGHT_SCRATCH.maxY = b4;
  TIGHT_SCRATCH.maxZ = b5;
  WIDE_SCRATCH.minX = minX;
  WIDE_SCRATCH.minY = minY;
  WIDE_SCRATCH.minZ = minZ;
  WIDE_SCRATCH.maxX = maxX;
  WIDE_SCRATCH.maxY = maxY;
  WIDE_SCRATCH.maxZ = maxZ;
  return updateDynamicAabbLeaf(tree, leaf, TIGHT_SCRATCH, WIDE_SCRATCH);
}

/** Steps of a steady motion that a leaf holds, 1. */
const HELD_STEPS: number = 2;

const TIGHT_SCRATCH = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
const WIDE_SCRATCH = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
