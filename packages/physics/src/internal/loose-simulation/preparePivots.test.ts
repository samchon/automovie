import assert from "node:assert/strict";
import { test } from "vitest";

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
