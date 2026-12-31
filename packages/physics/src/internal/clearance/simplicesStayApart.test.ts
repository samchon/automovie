import assert from "node:assert/strict";
import { test } from "vitest";

import { simplicesStayApart } from "./simplicesStayApart";

type Point = readonly [number, number, number];

/** Corners of a simplex: all at the start of a span, then all at its end. */
function moving(start: readonly Point[], end: readonly Point[]): Float64Array {
  return Float64Array.from([...start, ...end].flat());
}

/** A triangle in the plane across x that holds the origin of y and z, at the place `x`. */
const wall = (x: number): readonly Point[] => [[x, -1, -1], [x, 2, -1], [x, -1, 2]];

function ask(first: Float64Array, second: Float64Array, need: number, boxes: number = 100_000) {
  const budget = { boxes };
  const apart = simplicesStayApart(first, second, need, budget);
  return { apart, read: boxes - budget.boxes };
}

test("a point and a triangle that sweep the same room at different times stay apart", (): void => {
  // The point follows the wall three metres behind, so their swept boxes overlap but they never meet.
  const point = moving([[0, 0, 0]], [[10, 0, 0]]);
  const followed = moving(wall(3), wall(13));
  assert.deepEqual(ask(point, followed, 0.5), { apart: true, read: 1 });
});

test("a point that goes through a triangle between two clear ends is found", (): void => {
  const point = moving([[-5, 0, 0]], [[5, 0, 0]]);
  const still = moving(wall(0), wall(0));
  assert.equal(ask(point, still, 0.1).apart, false);
  // The same way beside the triangle is clear.
  const beside = moving([[-5, 0, -2]], [[5, 0, -2]]);
  assert.equal(ask(beside, still, 0.5).apart, true);
});

test("a graze is told from a passage just inside the distance", (): void => {
  // The point slides over the face of a triangle in the plane z = 0, half a metre above it.
  const floor = moving([[-1, -1, 0], [2, -1, 0], [-1, 2, 0]], [[-1, -1, 0], [2, -1, 0], [-1, 2, 0]]);
  const above = moving([[-3, 0, 0.5]], [[3, 0, 0.5]]);
  assert.equal(ask(above, floor, 0.49).apart, true);
  assert.equal(ask(above, floor, 0.51).apart, false);
});

test("two edges that cross on the way are found and two that stay level are not", (): void => {
  const lower = moving([[-1, 0, 0], [1, 0, 0]], [[-1, 0, 0], [1, 0, 0]]);
  const passing = moving([[0, -1, 1], [0, 1, 1]], [[0, -1, -1], [0, 1, -1]]);
  const staying = moving([[0, -1, 1], [0, 1, 1]], [[0, -1, 0.6], [0, 1, 0.6]]);
  assert.equal(ask(passing, lower, 0.5).apart, false);
  assert.equal(ask(staying, lower, 0.5).apart, true);
});

test("a spent budget and places that overflow prove nothing", (): void => {
  const point = moving([[0, 0, 5]], [[0, 0, 5]]);
  const still = moving(wall(9), wall(9));
  assert.equal(ask(point, still, 0.5, 0).apart, false);
  const far = moving([[Number.MAX_VALUE, 0, 0]], [[-Number.MAX_VALUE, 0, 0]]);
  assert.equal(ask(far, still, 0.5).apart, false);
});
