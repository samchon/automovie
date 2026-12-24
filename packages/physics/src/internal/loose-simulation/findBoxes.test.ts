import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBoxTree } from "./IBoxTree";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { refitBoxTree } from "./refitBoxTree";

/** Boxes spread over a room without any order. */
function spread(count: number, seed: number): Float64Array {
  let state: number = seed;
  function next(): number {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  }
  return Float64Array.from(Array.from({ length: count }, () => {
    const [x, y, z, a, b, c]: readonly number[] = Array.from({ length: 6 }, next);
    return [x, y, z, x + 0.2 * a, y + 0.2 * b, z + 0.2 * c];
  }).flat());
}

/** Every pair looked at by itself. */
function each(boxes: Float64Array, others: Float64Array, asked: number, from: number): readonly number[] {
  return Array.from({ length: boxes.length / 6 }, (_, box) => box).filter((box) => box >= from
    && [0, 1, 2].every((axis) => boxes[6 * box + axis] <= others[6 * asked + 3 + axis] && boxes[6 * box + 3 + axis] >= others[6 * asked + axis]));
}

test("a tree finds exactly the boxes that meet, also after they moved", (): void => {
  const [boxes, others]: readonly Float64Array[] = [spread(150, 7), spread(40, 11)];
  const tree: IBoxTree = buildBoxTree(boxes);
  let pairs: number = 0;
  function check(now: Float64Array): void {
    for (let asked: number = 0; asked < 40; ++asked) {
      const found: readonly number[] = findBoxes(tree, now, others, asked);
      assert.deepEqual(found, each(now, others, asked, 0));
      pairs += found.length;
    }
    for (let own: number = 0; own < 150; ++own) assert.deepEqual(findBoxes(tree, now, now, own, own + 1), each(now, now, own, own + 1));
  }
  check(boxes);
  assert.ok(pairs > 0 && pairs < 150 * 40);
  const moved: Float64Array = spread(150, 23);
  refitBoxTree(tree, moved);
  check(moved);
});

test("boxes without an end meet everything, and none is found among none", (): void => {
  const boxes: Float64Array = spread(9, 3);
  boxes.set([-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity], 6 * 4);
  const tree: IBoxTree = buildBoxTree(boxes);
  assert.deepEqual(findBoxes(tree, boxes, Float64Array.of(90, 90, 90, 91, 91, 91), 0), [4]);
  assert.deepEqual(findBoxes(tree, boxes, boxes, 4), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(findBoxes(buildBoxTree(new Float64Array(0)), new Float64Array(0), boxes, 0), []);
});

test("a box encloses the whole way of its points", (): void => {
  const [begin, end]: readonly Float64Array[] = [Float64Array.of(0, 0, 0, 1, 2, 3), Float64Array.of(0, -1, 0, 4, 2, 3)];
  assert.deepEqual([...boundPoints([begin, end], [[0, 1], [1]], [0.5, 0])], [-0.5, -1.5, -0.5, 4.5, 2.5, 3.5, 1, 2, 3, 4, 2, 3]);
});
