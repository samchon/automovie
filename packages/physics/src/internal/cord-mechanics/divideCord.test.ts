import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsCordMechanics as Cord } from "../../services/AutoMoviePhysicsCordMechanics";

test("a free span bends even when there are no overhangs", () => {
  assert.deepEqual(Cord.divide({
    type: "line", lengths: [0, 1, 0], bending: 2, limit: Infinity,
  }), { counts: [0, 2, 0], points: 3 });
  assert.deepEqual(Cord.divide({
    type: "line", lengths: [0.25, 1, 0.5], bending: 2, limit: 0.25,
  }), { counts: [1, 4, 2], points: 8 });
});

test("a ring counts its seam once and an open cord counts both ends", () => {
  const spans = { lengths: [0.5, 0.25], bending: 1, limit: Infinity };
  assert.deepEqual(Cord.divide({ ...spans, type: "closed" }), { counts: [2, 2], points: 4 });
  assert.deepEqual(Cord.divide({ ...spans, type: "open" }), { counts: [1, 1], points: 3 });
  assert.equal(Cord.divide({ ...spans, type: "open", bending: 1e-12 }).points, 750000000001);
});

test("rejects NaN segment bounds and negative or non-finite span lengths", () => {
  for (const bad of [
    { type: "open" as const, lengths: [1], bending: NaN, limit: 1 },
    { type: "open" as const, lengths: [1], bending: 1, limit: NaN },
    { type: "open" as const, lengths: [-1], bending: 1, limit: 1 },
    { type: "open" as const, lengths: [NaN], bending: 1, limit: 1 },
    { type: "open" as const, lengths: [Infinity], bending: 1, limit: 1 },
  ])
    assert.throws(() => Cord.divide(bad), RangeError);
});
