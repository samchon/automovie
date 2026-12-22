import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareFrozenGarmentTree } from "./prepareFrozenGarmentTree";

test("one frozen obstacle read serves static and swept cloth passes", () => {
  let reads = 0;
  const obstacle = [1];
  Object.defineProperty(obstacle, 0, { get: () => {
    ++reads;
    return 1;
  } });
  const initial = new Float64Array([0, 0, 0, 1, 0, 0]);
  const end = new Float64Array([2, 0, 0, 1, 0, 0]);
  const query = prepareFrozenGarmentTree([obstacle], 0.01, initial);
  for (const predicted of [initial, end, initial]) {
    const candidates: number[] = [];
    query({ position: initial, predicted, inverseMass: new Float64Array(0) })([0], 0, (slot) => candidates.push(slot));
    assert.deepEqual(candidates, predicted === initial ? [] : [0]);
  }
  assert.equal(reads, 1);
});
