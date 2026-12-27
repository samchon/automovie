import assert from "node:assert/strict";
import { test } from "vitest";

import { joinPoints } from "./joinPoints";

test("points that hang together through others name the least of them, in whichever order the pairs come", (): void => {
  const pairs: readonly (readonly [number, number])[] = [[5, 3], [6, 5], [1, 6], [4, 2]];
  for (const order of [pairs, [...pairs].reverse(), pairs.map(([a, b]): [number, number] => [b, a])])
    assert.deepEqual([...joinPoints(8, order)!], [0, 1, 2, 1, 2, 1, 1, 7]);
});

test("a ring of pairs joins no more than its points", (): void => {
  assert.deepEqual([...joinPoints(5, [[1, 2], [2, 3], [3, 1]])!], [0, 1, 1, 1, 4]);
});

test("without a pair nothing is joined", (): void => {
  assert.equal(joinPoints(4, []), null);
});
