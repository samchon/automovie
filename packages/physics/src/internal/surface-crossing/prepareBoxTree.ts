import type { AutoMoviePhysicsBoxTree } from "../../services/AutoMoviePhysicsBoxTree";
import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import { createDynamicAabbTree } from "./createDynamicAabbTree";
import { doCrossingBoxesMeet } from "./doCrossingBoxesMeet";
import { placeCrossingLeaf } from "./placeCrossingLeaf";
import { queryDynamicAabbTree } from "./queryDynamicAabbTree";
import { removeDynamicAabbLeaf } from "./removeDynamicAabbLeaf";

/** Keep boxes in a dynamic tree. The wide leaves choose, and the boxes themselves decide. */
export function prepareBoxTree(): AutoMoviePhysicsBoxTree.ITree {
  const tree: IDynamicAabbTree = createDynamicAabbTree();
  const held: Map<number, { leaf: IDynamicAabbNode; box: Float64Array }> = new Map();
  const stack: IDynamicAabbNode[] = [];
  return {
    put: (part, box): void => {
      const now: Float64Array = Float64Array.from(box);
      const before = held.get(part);
      const leaf: IDynamicAabbNode = placeCrossingLeaf(
        tree,
        before?.leaf ?? null,
        part,
        now,
        before?.box ?? null,
      );
      held.set(part, { leaf, box: now });
    },
    drop: (part): void => {
      const entry = held.get(part);
      if (entry === undefined) return;
      removeDynamicAabbLeaf(tree, entry.leaf);
      held.delete(part);
    },
    visit: (box, visit): void => {
      queryDynamicAabbTree(
        tree,
        box[0]!,
        box[1]!,
        box[2]!,
        box[3]!,
        box[4]!,
        box[5]!,
        stack,
        (part: number): void => {
          if (doCrossingBoxesMeet(box, held.get(part)!.box)) visit(part);
        },
      );
    },
  };
}
