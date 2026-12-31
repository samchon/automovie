import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { IBoxTree } from "./IBoxTree";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { refitBoxTree } from "./refitBoxTree";
import { repairBoxTree } from "./repairBoxTree";

/** Unit boxes whose lower x is stated, side by side along x when the values are apart. */
function row(xs: readonly number[]): Float64Array {
  return Float64Array.from(xs.flatMap((x) => [x, 0, 0, x + 1, 1, 1]));
}

/** Two clusters of `size` boxes that lie 1000 m apart, the first cluster first. */
function clusters(size: number): number[] {
  return Array.from({ length: 2 * size }, (_, i) => (i < size ? 2 * i : 1000 + 2 * (i - size)));
}

/** Operations that one query of a box near the first cluster costs, and what it finds. */
function visit(tree: IBoxTree, boxes: Float64Array): { readonly operations: number; readonly found: readonly number[] } {
  let operations = 0;
  const work: IAutoMovieWorkObserver = {
    reserve: () => () => {},
    debit(resource, amount = 1) {
      if (resource === "operations") operations += amount;
    },
  };
  const found = findBoxes(tree, boxes, Float64Array.of(0, 0, 0, 1.5, 1, 1), 0, 0, work);
  return { operations, found };
}

test.each([32, 64])("a tree of %i boxes is left alone while its neighbours stay neighbours", (size): void => {
  const xs = clusters(size);
  const tree = buildBoxTree(row(xs));
  const before = Array.from(tree.order);
  const moved = row(xs.map((x) => x + 3));
  refitBoxTree(tree, moved);
  assert.equal(repairBoxTree(tree, moved), 0);
  assert.deepEqual(Array.from(tree.order), before);
  assert.equal(tree.accepted, undefined);
});

test.each([32, 64])("parting neighbours of %i boxes are divided again where they stand", (size): void => {
  const xs = clusters(size);
  const tree = buildBoxTree(row(xs));
  // The boxes of the first cluster trade places with every second box of the other one.
  const edited = [...xs];
  for (let i = 0; i < size; i += 2) [edited[i], edited[size + i]] = [edited[size + i]!, edited[i]!];
  const boxes = row(edited);
  refitBoxTree(tree, boxes);
  const degraded = visit(tree, boxes);
  const shape = [Array.from(tree.nexts), Array.from(tree.firsts), Array.from(tree.counts)];
  assert.ok(repairBoxTree(tree, boxes) > 0);
  const repaired = visit(tree, boxes);
  const rebuilt = visit(buildBoxTree(boxes), boxes);
  // The answer and its order stay, and the search costs what it costs in a new tree.
  assert.deepEqual(repaired.found, degraded.found);
  assert.deepEqual(repaired.found, rebuilt.found);
  assert.ok(repaired.operations < degraded.operations, `${repaired.operations} of ${degraded.operations}`);
  assert.equal(repaired.operations, rebuilt.operations);
  assert.deepEqual([Array.from(tree.nexts), Array.from(tree.firsts), Array.from(tree.counts)], shape);
  assert.equal(repairBoxTree(tree, boxes), 0);
});

test("only the parted half is divided again", (): void => {
  // Two groups of eight; the edit interleaves the boxes within the first group alone.
  const near = [0, 2, 200, 202, 400, 402, 600, 602];
  const far = near.map((x) => 5000 + x);
  const tree = buildBoxTree(row([...near, ...far]));
  const boxes = row([0, 200, 400, 602, 2, 202, 402, 600, ...far]);
  refitBoxTree(tree, boxes);
  const untouched = Array.from(tree.order.subarray(8));
  assert.equal(repairBoxTree(tree, boxes), 1);
  assert.deepEqual(Array.from(tree.order.subarray(8)), untouched);
  assert.deepEqual(Array.from(tree.order.subarray(0, 4)).sort((a, b) => a - b), [0, 1, 4, 5]);
});

test("boxes that no division separates are accepted once", (): void => {
  const boxes = row(Array.from({ length: 16 }, () => 0));
  const tree = buildBoxTree(boxes);
  assert.ok(repairBoxTree(tree, boxes) > 0);
  assert.equal(repairBoxTree(tree, boxes), 0);
});

test("an empty tree and one leaf need no repair", (): void => {
  assert.equal(repairBoxTree(buildBoxTree(new Float64Array(0)), new Float64Array(0)), 0);
  const few = row([0, 5, 9]);
  assert.equal(repairBoxTree(buildBoxTree(few), few), 0);
});
