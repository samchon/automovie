import type { AutoMoviePhysicsBoxTree } from "../../services/AutoMoviePhysicsBoxTree";
import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import { createDynamicAabbTree } from "./createDynamicAabbTree";
import { placeCrossingLeaf } from "./placeCrossingLeaf";
import { removeDynamicAabbLeaf } from "./removeDynamicAabbLeaf";

/** Keep boxes in a dynamic tree. The wide leaves choose, and the boxes themselves decide. */
export function prepareBoxTree(): AutoMoviePhysicsBoxTree.ITree {
  const tree: IDynamicAabbTree = createDynamicAabbTree();
  const held: Map<number, { leaf: IDynamicAabbNode; box: Float64Array }> = new Map();
  const stack: IDynamicAabbNode[] = [];
  let nextScratch: Float64Array = new Float64Array(6);
  return {
    put: (part, box): void => {
      const before = held.get(part);
      if (before === undefined) {
        const now: Float64Array = new Float64Array(6);
        now[0] = box[0]!;
        now[1] = box[1]!;
        now[2] = box[2]!;
        now[3] = box[3]!;
        now[4] = box[4]!;
        now[5] = box[5]!;
        const leaf: IDynamicAabbNode = placeCrossingLeaf(tree, null, part, now, null);
        leaf.exactBox = now;
        held.set(part, { leaf, box: now });
        return;
      }
      nextScratch[0] = box[0]!;
      nextScratch[1] = box[1]!;
      nextScratch[2] = box[2]!;
      nextScratch[3] = box[3]!;
      nextScratch[4] = box[4]!;
      nextScratch[5] = box[5]!;
      const leaf: IDynamicAabbNode = placeCrossingLeaf(
        tree,
        before.leaf,
        part,
        nextScratch,
        before.box,
      );
      const previous: Float64Array = before.box;
      before.box = nextScratch;
      before.leaf = leaf;
      leaf.exactBox = nextScratch;
      nextScratch = previous;
    },
    drop: (part): void => {
      const entry = held.get(part);
      if (entry === undefined) return;
      removeDynamicAabbLeaf(tree, entry.leaf);
      held.delete(part);
    },
    visit: (box, visit): void => {
      const root: IDynamicAabbNode | null = tree.root;
      if (root === null) return;
      const minX: number = box[0]!;
      const minY: number = box[1]!;
      const minZ: number = box[2]!;
      const maxX: number = box[3]!;
      const maxY: number = box[4]!;
      const maxZ: number = box[5]!;
      const base: number = stack.length;
      let top: number = base;
      try {
        stack[top++] = root;
        while (top > base) {
          const node: IDynamicAabbNode = stack[--top]!;
          if (
            node.maxX < minX ||
            node.minX > maxX ||
            node.maxY < minY ||
            node.minY > maxY ||
            node.maxZ < minZ ||
            node.minZ > maxZ
          )
            continue;
          if (node.left === null) {
            const exact: Float64Array = node.exactBox!;
            if (
              minX <= exact[3]! && exact[0]! <= maxX &&
              minY <= exact[4]! && exact[1]! <= maxY &&
              minZ <= exact[5]! && exact[2]! <= maxZ
            )
              visit(node.proxyId);
          } else {
            stack[top++] = node.left;
            stack[top++] = node.right!;
          }
        }
      } finally {
        stack.length = base;
      }
    },
  };
}
