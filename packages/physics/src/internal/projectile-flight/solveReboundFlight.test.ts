import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { solveReboundFlight } from "./solveReboundFlight";

const g = Gravity.STANDARD;
const from = { x: 0, y: 2 + 0.25 + g / 32, z: 0 };
const up = (1 + g / 4) / 2;
const to = { x: 0, y: 2 + up / 8 - g / 128, z: 0 };
// Closed-form endpoints after 0.25 s down, then 0.125 s up.
const rounding = 32 * Number.EPSILON;

test("one level impact admits the descending and ascending branches only", () => {
  const result = solveReboundFlight(from, to, 2, 0.375, 0.5);
  assert.ok(result);
  assert.ok(nclose(result.time, 0.25, rounding));
  assert.ok(vclose(result.velocity, { x: 0, y: -1, z: 0 }, rounding));
  assert.equal(solveReboundFlight(from, to, 2, 2, 0.5), null);
  assert.equal(solveReboundFlight(from, to, 2, 0.375, 0), null);
  assert.equal(solveReboundFlight(from, to, to.y, 0.375, 0.5), null);
  assert.equal(solveReboundFlight(from, to, 2, Infinity, 0.5), null);
});

test("a spinning-up sphere inverts sliding and rolling tangential impacts", () => {
  for (const friction of [0, 0.01, 1]) {
    // A solid sphere loses at most 2/7 of its velocity to acquire rolling spin.
    const change = Math.min(2 / 7, friction * 1.5 * (1 + g / 4));
    const mark = { ...to, z: 0.25 + (1 - change) / 8 };
    const result = solveReboundFlight(from, mark, 2, 0.375, 0.5, { friction, gyration: 2 / 5 });
    assert.ok(result);
    assert.ok(vclose(result.velocity, { x: 0, y: -1, z: 1 }, rounding));
    assert.equal(solveReboundFlight(from, mark, 2, 0.375, 0.5), null);
  }
});
