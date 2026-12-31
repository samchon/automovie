import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layGarmentChart } from "./layGarmentChart";

/** A unit square in two triangles on its diagonal from the origin, and the places of their six corners. */
const indices = [0, 1, 2, 0, 2, 3];
const rest = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0];
const square = (x: number, y: number): IAutoMovieVector2[] =>
  [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [x, y]].map(([x, y]) => ({ x: x!, y: y! }));

test("a corner that steps across the opposite side is taken until its triangle loses its area or turns over", (): void => {
  // The last corner goes straight down through the middle of the diagonal. Twice the area of its triangle is y - x.
  for (const half of [0.5, 2 ** -30]) {
    const places = square(0.5 - half, 0.5 + half);
    const laid = layGarmentChart(rest, indices, places);
    assert.equal(laid.flat, places);
    assert.deepEqual(laid.reversals, []);
  }
  for (const places of [square(0.5, 0.5), square(2 ** 600, -(2 ** 600))]) {
    const given = places.map((place) => ({ ...place }));
    const laid = layGarmentChart(rest, indices, places);
    assert.deepEqual(laid.flat.slice(0, 3), given.slice(0, 3));
    assert.deepEqual(laid.flat.slice(3), Array.from({ length: 3 }, () => ({ x: 0, y: 0 })));
    assert.deepEqual(laid.reversals, []);
    assert.deepEqual(places, given);
  }
  const turned = layGarmentChart(rest, indices, square(0.75, 0.25));
  assert.deepEqual(turned.reversals.map(({ path, value }) => [path, value]), [["cloth", [1]]]);
});

test("a piece may be mirrored as a whole, and only faces of one piece are compared", (): void => {
  const mirrored = square(0, 1).map(({ x, y }) => ({ x: -x, y }));
  assert.deepEqual(layGarmentChart(rest, indices, mirrored).reversals, []);
  // Folded back over its neighbour along the seam that they share.
  const folded = square(1, 0);
  assert.deepEqual(layGarmentChart(rest, indices, folded).reversals.map(({ value }) => value), [[1]]);
  // Under names of their own, or with the seam laid apart, the two are pieces that may each lie either way.
  assert.deepEqual(layGarmentChart(rest, indices, folded, ["front", "back"]).reversals, []);
  const apart = folded.map(({ x, y }, corner) => (corner < 3 ? { x, y } : { x: x + 2, y }));
  assert.deepEqual(layGarmentChart(rest, indices, apart).reversals, []);
  // Names for another number of faces separate nothing and are told.
  const short = layGarmentChart(rest, indices, folded, ["front"]);
  assert.deepEqual(short.identifiers.map(({ path, value }) => [path, value]), [["cloth.charts", 1]]);
  assert.deepEqual(short.reversals.map(({ value }) => value), [[1]]);
  assert.equal(short.piece, undefined);
});

test("a pattern of a wrong length gives way to the rest shape of each triangle", (): void => {
  const laid = layGarmentChart(rest, indices, square(0, 1).slice(1));
  assert.equal(laid.stated, false);
  assert.deepEqual(laid.reversals, []);
  // The first triangle has its legs along the axes of the plane already.
  assert.deepEqual(laid.flat.slice(0, 3), [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }]);
  assert.deepEqual([laid.piece!(0), laid.piece!(2), laid.piece!(3)], ["0", "0", "1"]);
});
