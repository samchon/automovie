import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareClothBoxQuery } from "./prepareClothBoxQuery";
import { prepareIndexedClothSweptTree } from "./prepareIndexedClothSweptTree";

test("a repeated empty search reads no tree nodes until its separating plane is touched", () => {
  let reads = 0;
  // Two leaves at 1 and 3. Packed box zero is unused.
  const bounds = new Proxy([
    0, 0, 0, 0, 0, 0,
    1, 0, 0, 3, 0, 0,
    1, 0, 0, 1, 0, 0,
    3, 0, 0, 3, 0, 0,
  ], {
    get(target, key, receiver) {
      ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const position = new Float64Array(3);
  const predicted = position.slice();
  const query = prepareClothBoxQuery({ position, predicted, inverseMass: new Float64Array(0) },
    2, 0, bounds, new Uint32Array([0, 0, 3, 0]), true);
  const point = [0];
  function read(end: number, first: number = 0): number[] {
    predicted[0] = end;
    const hits: number[] = [];
    query(point, first, (slot) => hits.push(slot));
    return hits;
  }
  assert.deepEqual(read(0), []);
  assert.ok(reads > 0);
  reads = 0;
  for (let i = 0; i < 100; ++i) assert.deepEqual(read(i / 100), []);
  assert.equal(reads, 0);
  assert.deepEqual(read(1), [0]);
  assert.ok(reads > 0);
  assert.deepEqual(read(3), [0, 1]);
  reads = 0;
  assert.deepEqual(read(2), [0]);
  assert.ok(reads <= 12); // Only the two leaves.
  assert.deepEqual(read(3, 1), [1]);
  assert.deepEqual(read(3), [0, 1]);
  assert.throws(() => query(point, 1, () => { throw new Error("abort"); }), /abort/u);
  assert.deepEqual(read(3, 1), [1]);
});

test("frozen candidate reuse agrees with a fresh traversal for every axis, suffix and gap touch", () => {
  const features = [[1], [2], [3], [4], [5]];
  const point = [0];
  for (const axis of [0, 1, 2]) {
    const position = new Float64Array(18);
    for (let i = 1; i <= 5; ++i) position[3 * i + axis] = i;
    const predicted = position.slice();
    const moment = { position, predicted, inverseMass: new Float64Array(0) };
    const plain = prepareIndexedClothSweptTree(features, 0.25)()(moment);
    const frozen = prepareIndexedClothSweptTree(features, 0.25, true)()(moment);
    for (let first = 0; first <= 5; ++first)
      for (const start of [6, 4.25, 1, -1, 2.5])
        for (const end of [3, 1.75, 0.75, 2.25, 6, -1, 5]) {
          position[axis] = start;
          predicted[axis] = end;
          const expected: number[] = [];
          const actual: number[] = [];
          plain(point, first, (slot) => expected.push(slot));
          frozen(point, first, (slot) => actual.push(slot));
          assert.deepEqual(actual, expected);
        }
  }
});
