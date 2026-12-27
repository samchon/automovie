import assert from "node:assert/strict";
import { test } from "vitest";

import { eliminateBlocks } from "./eliminateBlocks";
import { prepareElimination } from "./prepareElimination";
import { preparePivots } from "./preparePivots";

test("a chain removes one end at a time with subquadratic pivot reads", (): void => {
  for (const count of [100, 200]) {
    const leaves: number[] = new Array<number>(count).fill(1);
    const degrees: number[] = new Array<number>(count).fill(2);
    degrees[0] = degrees[count - 1] = 1;
    let reads: number = 0;
    for (let i: number = 0; i < count; ++i)
      Object.defineProperty(leaves, i, { get: () => { ++reads; return 1; } });
    const pivot = preparePivots(leaves, degrees);
    for (let i: number = 0; i < count; ++i) {
      assert.equal(pivot(i === 0 ? [] : [i]), i);
      if (i + 1 < count) --degrees[i + 1]!;
    }
    assert.ok(reads < 2 * count * (1 + 2 * Math.ceil(Math.log2(count))), String(reads));
    const ordered = prepareElimination(
      leaves, leaves.map(() => false),
      Array.from({ length: count - 1 }, (_, i) => [i, i + 1] as const),
    );
    assert.deepEqual(ordered.order, Array.from({ length: count }, (_, i) => i));
    assert.equal(ordered.numbers, 3 * count - 2);
  }
});

test("a dependent condition waits for a place and a tie goes to the lower index", (): void => {
  const leaves: number[] = [-3, -1, 1, 0, -1];
  const degrees: number[] = [0, 1, 2, 2, 0];
  const pivot = preparePivots(leaves, degrees);
  assert.equal(pivot([]), 2);
  leaves[1] = 0;
  assert.equal(pivot([1]), 1);
  assert.equal(pivot([]), 3);
  assert.equal(pivot([]), 4);
  assert.equal(pivot([]), 0);
  const order = prepareElimination([1, 1, 1], [true, false, true], [[0, 1], [1, 2]]);
  assert.deepEqual(order.order, [1, 0, 2]);
  assert.deepEqual(order.later, [[2], [0, 2], []]);
});

test("chains and stars retain just their edges and solve for a uniform displacement", (): void => {
  for (const count of [100, 200])
    for (const star of [true, false]) {
      const blocks = Array.from({ length: count }, (_, i) => i);
      const edges = blocks.slice(1).map((i) => [star ? 0 : i - 1, i] as const);
      // The condition flags map to one changing balance of places per node.
      // Observe reads of those balances in the elimination that actually orders the blocks.
      let reads = 0;
      const flags = blocks.map((): boolean => false);
      const map = flags.map.bind(flags);
      flags.map = function <T>(visit: (value: boolean, index: number, all: boolean[]) => T, receiver?: unknown): T[] {
        const balances = map(visit, receiver);
        balances.forEach((initial, i) => {
          let current = initial;
          Object.defineProperty(balances, i, {
            get: () => { ++reads; return current; },
            set: (value: T) => { current = value; },
          });
        });
        return balances;
      };
      const ordered = prepareElimination(blocks.map(() => 1), flags, edges);
      // Removing a leaf in a tree leaves one neighbour until the last node.
      // Each removal and each changed neighbour updates at most one branch per level.
      const updates = count + edges.length;
      const comparisons = count - 1 + updates * Math.ceil(Math.log2(count));
      assert.ok(reads >= updates && reads <= updates + 2 * comparisons, JSON.stringify({ count, star, reads }));
      // At the final edge of the star the hub and last leaf tie.
      const expected = star ? [...blocks.slice(1, -1), 0, count - 1] : blocks;
      assert.deepEqual(ordered.order, expected);
      assert.equal(ordered.numbers, 3 * count - 2);
      assert.equal(ordered.work, 4 * (count - 1) + 1);
      assert.equal(ordered.schurDest!.length, count - 1);
      const values = new Float64Array(ordered.numbers);
      const cell = (a: number, b: number): number => ordered.offsets.get(count * a + b)!;
      // Unit mass at every node, unit springs on each edge. A uniform
      // displacement stretches no spring, so only the diagonal mass acts.
      for (const i of blocks) values[cell(i, i)] = 1;
      for (const [a, b] of edges) {
        ++values[cell(a, a)]!;
        ++values[cell(b, b)]!;
        values[cell(a, b)] = values[cell(b, a)] = -1;
      }
      const right = new Float64Array(count).fill(1);
      assert.equal(eliminateBlocks(ordered, values, right), true);
      for (const x of right) assert.ok(Math.abs(x - 1) < 1e-12);
    }
});

test("two identical constraints on one place leave the last pivot singular", (): void => {
  const ordered = prepareElimination([1, 1, 1], [true, false, true], [[0, 1], [1, 2]]);
  const values = new Float64Array(ordered.numbers);
  for (const key of [1, 3, 4, 5, 7]) values[ordered.offsets.get(key)!] = 1;
  assert.equal(eliminateBlocks(ordered, values, Float64Array.of(1, 2, 1)), false);
});
