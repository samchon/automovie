import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import { createDynamicAabbTree } from "./createDynamicAabbTree";
import { insertDynamicAabbLeaf } from "./insertDynamicAabbLeaf";
import { queryDynamicAabbTree } from "./queryDynamicAabbTree";
import { removeDynamicAabbLeaf } from "./removeDynamicAabbLeaf";
import { updateDynamicAabbLeaf } from "./updateDynamicAabbLeaf";

interface IBox {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

function overlaps(a: IBox, b: IBox): boolean {
  return (
    a.maxX >= b.minX &&
    b.maxX >= a.minX &&
    a.maxY >= b.minY &&
    b.maxY >= a.minY &&
    a.maxZ >= b.minZ &&
    b.maxZ >= a.minZ
  );
}

describe("DynamicAabbTree (btDbvt)", (): void => {
  test("matches brute-force overlap queries across inserts, fat-margin updates and removals", (): void => {
    const tree = createDynamicAabbTree();
    const boxes: (IBox | null)[] = [];
    const leaves: (IDynamicAabbNode | null)[] = [];
    let seed: number = 1337;
    function nextRand(): number {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    for (let i: number = 0; i < 80; ++i) {
      const cx: number = (nextRand() - 0.5) * 10;
      const cy: number = (nextRand() - 0.5) * 10;
      const cz: number = (nextRand() - 0.5) * 10;
      const hx: number = 0.2 + nextRand() * 0.8;
      const hy: number = 0.2 + nextRand() * 0.8;
      const hz: number = 0.2 + nextRand() * 0.8;
      const box: IBox = {
        minX: cx - hx,
        minY: cy - hy,
        minZ: cz - hz,
        maxX: cx + hx,
        maxY: cy + hy,
        maxZ: cz + hz,
      };
      boxes.push(box);
      leaves.push(
        insertDynamicAabbLeaf(
          tree,
          box.minX - 0.05,
          box.minY - 0.05,
          box.minZ - 0.05,
          box.maxX + 0.05,
          box.maxY + 0.05,
          box.maxZ + 0.05,
          i,
        ),
      );
    }
    assert.equal(tree.leaves, 80);

    // Move half the boxes (some within fat margin, some far away) and remove 10.
    for (let i: number = 0; i < 40; ++i) {
      const b: IBox = boxes[i]!;
      const shift: number = i < 20 ? 0.01 : 2.5;
      b.minX += shift;
      b.maxX += shift;
      b.minY -= shift * 0.5;
      b.maxY -= shift * 0.5;
      const oldLeaf: IDynamicAabbNode = leaves[i]!;
      const newLeaf: IDynamicAabbNode = updateDynamicAabbLeaf(
        tree,
        oldLeaf,
        b,
        {
          minX: b.minX - 0.05,
          minY: b.minY - 0.05,
          minZ: b.minZ - 0.05,
          maxX: b.maxX + 0.05,
          maxY: b.maxY + 0.05,
          maxZ: b.maxZ + 0.05,
        },
      );
      if (i < 20) assert.strictEqual(newLeaf, oldLeaf);
      leaves[i] = newLeaf;
    }
    for (let i: number = 70; i < 80; ++i) {
      removeDynamicAabbLeaf(tree, leaves[i]!);
      leaves[i] = null;
      boxes[i] = null;
    }
    assert.equal(tree.leaves, 70);

    const stack: IDynamicAabbNode[] = [];
    for (let i: number = 0; i < 70; ++i) {
      const q: IBox = boxes[i]!;
      const found: Set<number> = new Set();
      queryDynamicAabbTree(
        tree,
        q.minX,
        q.minY,
        q.minZ,
        q.maxX,
        q.maxY,
        q.maxZ,
        stack,
        (id: number): void => {
          if (overlaps(q, boxes[id]!)) found.add(id);
        },
      );
      const expected: Set<number> = new Set();
      for (let j: number = 0; j < 70; ++j)
        if (overlaps(q, boxes[j]!)) expected.add(j);
      assert.deepEqual(found, expected);
    }
  });
});
