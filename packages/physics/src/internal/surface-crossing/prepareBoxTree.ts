import type { AutoMoviePhysicsBoxTree } from "../../services/AutoMoviePhysicsBoxTree";
import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import { createDynamicAabbTree } from "./createDynamicAabbTree";
import { placeCrossingLeaf } from "./placeCrossingLeaf";
import { queryDynamicAabbTree } from "./queryDynamicAabbTree";
import { removeDynamicAabbLeaf } from "./removeDynamicAabbLeaf";

/** Keep boxes in a dynamic tree. The wide leaves choose, and the boxes themselves decide. */
export function prepareBoxTree(): AutoMoviePhysicsBoxTree.ITree {
  const tree: IDynamicAabbTree = createDynamicAabbTree();
  const held: Map<number, { leaf: IDynamicAabbNode; box: Float64Array }> = new Map();
  const stack: IDynamicAabbNode[] = [];
  let nextScratch: Float64Array = new Float64Array(6);
  return {
    put: (part, box): void => {
      const b0: number = box[0]!;
      const b1: number = box[1]!;
      const b2: number = box[2]!;
      const b3: number = box[3]!;
      const b4: number = box[4]!;
      const b5: number = box[5]!;
      if (b0 <= b3 && b1 <= b4 && b2 <= b5) hold(part, b0, b1, b2, b3, b4, b5);
      else throw new RangeError("Box minimum corners must not exceed maximum corners.");
    },
    drop: (part): void => {
      const entry = held.get(part);
      if (entry === undefined) return;
      removeDynamicAabbLeaf(tree, entry.leaf);
      held.delete(part);
    },
    visit: (box, visit): void => {
      if (tree.root === null) return;
      const minX: number = box[0]!;
      const minY: number = box[1]!;
      const minZ: number = box[2]!;
      const maxX: number = box[3]!;
      const maxY: number = box[4]!;
      const maxZ: number = box[5]!;
      if (minX > maxX || minY > maxY || minZ > maxZ) return;
      queryDynamicAabbTree(tree, minX, minY, minZ, maxX, maxY, maxZ, stack, (part, leaf) => {
        const exact: Float64Array = leaf.exactBox!;
        if (
          minX <= exact[3]! && exact[0]! <= maxX &&
          minY <= exact[4]! && exact[1]! <= maxY &&
          minZ <= exact[5]! && exact[2]! <= maxZ
        )
          visit(part);
      });
    },
  };

  /** Insert or move the leaf of an ordered box. An unchanged box costs no write. */
  function hold(
    part: number,
    b0: number,
    b1: number,
    b2: number,
    b3: number,
    b4: number,
    b5: number,
  ): void {
    const before = held.get(part);
    if (before === undefined) {
      const now: Float64Array = new Float64Array(6);
      now[0] = b0;
      now[1] = b1;
      now[2] = b2;
      now[3] = b3;
      now[4] = b4;
      now[5] = b5;
      const leaf: IDynamicAabbNode = placeCrossingLeaf(tree, null, part, now, null);
      leaf.exactBox = now;
      held.set(part, { leaf, box: now });
      return;
    }
    const previous: Float64Array = before.box;
    if (
      Object.is(previous[0], b0) && Object.is(previous[1], b1) &&
      Object.is(previous[2], b2) && Object.is(previous[3], b3) &&
      Object.is(previous[4], b4) && Object.is(previous[5], b5)
    )
      return;
    nextScratch[0] = b0;
    nextScratch[1] = b1;
    nextScratch[2] = b2;
    nextScratch[3] = b3;
    nextScratch[4] = b4;
    nextScratch[5] = b5;
    const leaf: IDynamicAabbNode = placeCrossingLeaf(
      tree,
      before.leaf,
      part,
      nextScratch,
      before.box,
    );
    before.box = nextScratch;
    before.leaf = leaf;
    leaf.exactBox = nextScratch;
    nextScratch = previous;
  }
}
