import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import { createDynamicAabbTree } from "./createDynamicAabbTree";
import { insertDynamicAabbLeaf } from "./insertDynamicAabbLeaf";
import { placeCrossingLeaf } from "./placeCrossingLeaf";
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
  test("a stack frame retains its caller's pending nodes across a hit, a miss and a throw", () => {
    const tree = createDynamicAabbTree();
    const first = insertDynamicAabbLeaf(tree, 0, 0, 0, 1, 1, 1, 1);
    insertDynamicAabbLeaf(tree, 2, 0, 0, 3, 1, 1, 2);
    let writes = 0;
    const stack = new Proxy([first], {
      set(target, key, value) {
        assert.notEqual(key, "0");
        if (key !== "length") ++writes;
        return Reflect.set(target, key, value);
      },
    });
    const stop = new Error("stop");
    for (const end of [3, -1, 0, 3]) {
      const hits: number[] = [];
      writes = 0;
      const run = (): void => queryDynamicAabbTree(tree, -2, 0, 0, end, 1, 1, stack, (id) => {
        hits.push(id);
        if (end === 0) throw stop;
      });
      if (end === 0) assert.throws(run, (error: unknown) => error === stop);
      else run();
      assert.deepEqual(hits.sort((a, b) => a - b), end === 3 ? [1, 2] : end === 0 ? [1] : []);
      assert.equal(stack.length, 1);
      assert.equal(stack[0], first);
      assert.ok(writes > 0 && writes <= 3);
    }
  });

  test("concentric crossing bars can overlap in their bounds while missing the query", () => {
    for (const count of [64, 128]) {
      const tree = createDynamicAabbTree();
      const boxes: IBox[] = [];
      for (let i = 0; i < count; ++i) {
        const x = i % 2 ? 1 : 0.1;
        const y = i % 2 ? 0.1 : 1;
        boxes.push({ minX: -x, minY: -y, minZ: -1, maxX: x, maxY: y, maxZ: 1 });
        insertDynamicAabbLeaf(tree, -x, -y, -1, x, y, 1, i);
      }
      let visits = 0;
      const stack = new Proxy<IDynamicAabbNode[]>([], {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          return Reflect.get(target, key);
        },
      });
      for (const [x, y] of [[0.75, 0.75], [1, 0], [0, 0], [2, 2]] as const) {
        const probe = { minX: x, minY: y, minZ: 0, maxX: x, maxY: y, maxZ: 0 };
        const found: number[] = [];
        visits = 0;
        queryDynamicAabbTree(tree, x, y, 0, x, y, 0, stack, (id) => { found.push(id); });
        assert.deepEqual(found.sort((a, b) => a - b), boxes.flatMap((box, i) => overlaps(box, probe) ? [i] : []));
        // Even a miss can reach every branch of a tree with overlapping bounds.
        assert.ok(visits <= (x > 1 ? 1 : 2 * count - 1));
      }
    }
  });

  test("refits after moving and deleting leaves keep exact unions and local balance", () => {
    for (const count of [64, 128]) {
      const tree = createDynamicAabbTree();
      const leaves = new Map<number, IDynamicAabbNode>();
      const tracked = new Set<IDynamicAabbNode>();
      const visited = new Set<IDynamicAabbNode>();
      let reads = 0;
      // Count bound reads during an edit, independently of the invariant check.
      function check(node: IDynamicAabbNode, parent: IDynamicAabbNode | null): number {
        assert.equal(node.parent, parent);
        if (!tracked.has(node)) {
          let x = node.minX;
          Object.defineProperty(node, "minX", {
            get() {
              ++reads;
              visited.add(node);
              return x;
            },
            set(next: number) {
              x = next;
            },
          });
          tracked.add(node);
        }
        const { left, right } = node;
        if (!left) {
          assert.equal(right, null);
          assert.equal(node.height, 0);
          assert.equal(node, leaves.get(node.proxyId));
          return 0;
        }
        assert.ok(right && left !== right);
        assert.equal(node.proxyId, -1);
        const a = check(left, node);
        const b = check(right, node);
        assert.ok(Math.abs(a - b) <= 1);
        const height = 1 + Math.max(a, b);
        assert.equal(node.height, height);
        for (const key of ["minX", "minY", "minZ"] as const)
          assert.equal(node[key], Math.min(left[key], right[key]));
        for (const key of ["maxX", "maxY", "maxZ"] as const)
          assert.equal(node[key], Math.max(left[key], right[key]));
        return height;
      }
      for (let i = 0; i < count; ++i) {
        leaves.set(i, insertDynamicAabbLeaf(tree, i, -i, 2 * i, i + 1, 1 - i, 2 * i + 1, i));
        check(tree.root!, null);
      }
      for (const [i, leaf] of leaves) {
        const x = 3 * (count - i);
        const box = { minX: x, minY: i, minZ: -x, maxX: x + 1, maxY: i + 1, maxZ: 1 - x };
        const height = tree.root!.height;
        reads = 0;
        visited.clear();
        const moved = updateDynamicAabbLeaf(tree, leaf, box, box);
        // Removal and insertion each follow a path. Count distinct
        // nodes as well as repeated reads during the rotations.
        assert.ok(visited.size <= 8 * height + 1);
        assert.ok(reads <= 26 * height + 2);
        assert.equal(leaf.parent, null);
        leaves.set(i, moved);
        check(tree.root!, null);
        for (const key of ["minX", "minY", "minZ", "maxX", "maxY", "maxZ"] as const)
          assert.equal(moved[key], box[key]);
        reads = 0;
        assert.equal(updateDynamicAabbLeaf(tree, moved, box, box), moved);
        assert.ok(reads <= 1);
      }
      for (let i = 0; i < count; ++i) {
        const id = (37 * i) % count;
        const leaf = leaves.get(id)!;
        const height = tree.root!.height;
        reads = 0;
        visited.clear();
        removeDynamicAabbLeaf(tree, leaf);
        // A double rotation refits four branches, reading at most
        // the branch and two children each time.
        assert.ok(visited.size <= 4 * height);
        assert.ok(reads <= 12 * height);
        leaves.delete(id);
        assert.equal(leaf.parent, null);
        assert.equal(tree.leaves, leaves.size);
        if (leaves.size) check(tree.root!, null);
        else assert.equal(tree.root, null);
      }
    }
  });

  test("ordered rows bound insertion and query visits even after removing neighbours", () => {
    const results = [];
    for (const count of [64, 128])
      for (const order of ["forward", "reverse", "shuffled", "coincident"]) {
        const tree = createDynamicAabbTree();
        const boxes = new Map<number, IBox>();
        const leaves: IDynamicAabbNode[] = [];
        const visited = new Set<IDynamicAabbNode>();
        const tracked = new Set<IDynamicAabbNode>();
        // Observe existing bounds without replacing the tree, its nodes or its decisions.
        function track(node: IDynamicAabbNode): void {
          let value = node.minX;
          Object.defineProperty(node, "minX", {
            get() {
              visited.add(node);
              return value;
            },
            set(next: number) {
              value = next;
            },
          });
          tracked.add(node);
        }
        let insertion = 0;
        for (let i = 0; i < count; ++i) {
          const id = order === "forward" ? i : order === "reverse" ? count - i - 1 : (37 * i) % count;
          const x = order === "coincident" ? 0 : 2 * id;
          boxes.set(id, { minX: x, minY: 0, minZ: 0, maxX: x + 1, maxY: 1, maxZ: 1 });
          visited.clear();
          const leaf = insertDynamicAabbLeaf(tree, x, 0, 0, x + 1, 1, 1, id);
          insertion += visited.size;
          leaves[id] = leaf;
          for (let node: IDynamicAabbNode | null = leaf; node; node = node.parent)
            if (!tracked.has(node)) track(node);
        }
        let visits = 0, peak = 0;
        const stack = new Proxy<IDynamicAabbNode[]>([], {
          get(target, key) {
            if (typeof key === "string" && key !== "length") ++visits;
            return Reflect.get(target, key);
          },
          set(target, key, value) {
            if (typeof key === "string" && key !== "length") peak = Math.max(peak, Number(key) + 1);
            return Reflect.set(target, key, value);
          },
        });
        function query(x: number, y: number, z: number, end: number): number {
          const probe = { minX: x, minY: y, minZ: z, maxX: end, maxY: y, maxZ: z };
          const expected = [...boxes].filter(([, box]) => overlaps(box, probe)).map(([id]) => id);
          const found: number[] = [];
          visits = 0;
          queryDynamicAabbTree(tree, x, y, z, end, y, z, stack, (id) => { found.push(id); });
          assert.deepEqual(found.sort((a, b) => a - b), expected.sort((a, b) => a - b));
          return visits;
        }
        let worst = 0, deepest = 0;
        for (const remove of [false, true]) {
          if (remove)
            for (let i = 0; i < count / 2; ++i) {
              removeDynamicAabbLeaf(tree, leaves[i]!);
              boxes.delete(i);
            }
          assert.equal(tree.leaves, boxes.size);
          assert.equal(tree.root!.parent, null);
          // Measure the actual depth through leaf handles, independently
          // of any height recorded on a branch.
          for (const id of boxes.keys()) {
            let node = leaves[id]!;
            let depth = 0;
            while (node.parent) {
              assert.ok(node.parent.left === node || node.parent.right === node);
              node = node.parent;
              ++depth;
              assert.ok(depth < boxes.size);
            }
            assert.equal(node, tree.root);
            deepest = Math.max(deepest, depth);
          }
          for (const id of boxes.keys()) {
            if (order === "coincident") break;
            const x = 2 * id;
            worst = Math.max(worst, query(x + 0.5, 0.5, 0.5, x + 0.5),
              query(x + 1, 1, 1, x + 1), query(x + 1.5, 0, 0, x + 1.5));
          }
          // A dense answer may visit the whole tree, but need not keep it on the stack.
          query(0, 0, 0, 2 * count);
          worst = Math.max(worst, query(-1, 0, 0, -1));
        }
        results.push({ count, order, insertion, worst, peak, deepest });
      }
    for (const { count, insertion, worst, peak, deepest } of results) {
      // Minimum leaves at height h grow as Fibonacci numbers. A descent
      // reads two children per level, plus at most two more for rotations.
      const height = 2 * (32 - Math.clz32(count - 1));
      assert.ok(insertion <= 4 * count * height && worst <= 2 * height + 1 && peak <= height + 1 && deepest <= height,
        JSON.stringify(results));
    }
  });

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

  test("placeCrossingLeaf holds steady-motion leaves without reinsertion and reinserts on jumps", (): void => {
    for (const count of [8, 16]) {
      const tree = createDynamicAabbTree();
      const leaves: IDynamicAabbNode[] = [];
      const prev: Float64Array[] = [];
      for (let i = 0; i < count; ++i) {
        const box = new Float64Array([i * 4, 0, 0, i * 4 + 1, 1, 1]);
        leaves.push(placeCrossingLeaf(tree, null, i, box, null));
        prev.push(box);
      }
      // Step 1 widens each fat leaf forward by 2 * dx = 0.25 (reinsertion).
      let step1Reinserts = 0;
      for (let i = 0; i < count; ++i) {
        const next = new Float64Array([i * 4 + 0.125, 0, 0, i * 4 + 1.125, 1, 1]);
        const updated = placeCrossingLeaf(tree, leaves[i]!, i, next, prev[i]!);
        if (updated !== leaves[i]) ++step1Reinserts;
        leaves[i] = updated;
        prev[i] = next;
      }
      assert.equal(step1Reinserts, count);
      // Steps 2 and 3 advance by +0.125 within the 0.25 fat margin: 0 reinsertions.
      let steadyReinserts = 0;
      for (const shift of [0.25, 0.375]) {
        for (let i = 0; i < count; ++i) {
          const next = new Float64Array([i * 4 + shift, 0, 0, i * 4 + 1 + shift, 1, 1]);
          const updated = placeCrossingLeaf(tree, leaves[i]!, i, next, prev[i]!);
          if (updated !== leaves[i]) ++steadyReinserts;
          leaves[i] = updated;
          prev[i] = next;
        }
      }
      assert.equal(steadyReinserts, 0);
      // A large jump outside the fat margin triggers reinsertion for every leaf.
      let jumpReinserts = 0;
      for (let i = 0; i < count; ++i) {
        const next = new Float64Array([i * 4 + 2, 0, 0, i * 4 + 3, 1, 1]);
        const updated = placeCrossingLeaf(tree, leaves[i]!, i, next, prev[i]!);
        if (updated !== leaves[i]) ++jumpReinserts;
        leaves[i] = updated;
        prev[i] = next;
      }
      assert.equal(jumpReinserts, count);
    }
  });
});
