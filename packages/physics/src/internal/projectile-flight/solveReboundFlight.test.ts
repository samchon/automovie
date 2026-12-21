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

test("one level impact admits the descending and ascending branches and classifies refusals", () => {
  const result = solveReboundFlight(from, to, 2, 0.375, 0.5);
  assert.ok(result.success);
  assert.ok(nclose(result.value.time, 0.25, rounding));
  assert.ok(vclose(result.value.velocity, { x: 0, y: -1, z: 0 }, rounding));

  // No bracket (infeasible duration).
  const noBracket = solveReboundFlight(from, to, 2, 2, 0.5);
  assert.ok(!noBracket.success);
  assert.equal(noBracket.errors[0]?.cause, "infeasible");
  assert.equal(noBracket.errors[0]?.termination, "infeasible");
  assert.equal(noBracket.errors[0]?.solverWitness?.task, "reboundBracket");

  // Invalid restitution.
  const badRestitution = solveReboundFlight(from, to, 2, 0.375, 0);
  assert.ok(!badRestitution.success);
  assert.equal(badRestitution.errors[0]?.cause, "invalidInput");
  assert.equal(badRestitution.errors[0]?.path, "restitution");

  // Invalid arrival height (on the bounce plane).
  const badHeight = solveReboundFlight(from, to, to.y, 0.375, 0.5);
  assert.ok(!badHeight.success);
  assert.equal(badHeight.errors[0]?.cause, "invalidInput");
  assert.equal(badHeight.errors[0]?.path, "to.y");

  // Infinite duration exceeds the free-fall sum (infeasible bracket, no finite guard).
  const infDuration = solveReboundFlight(from, to, 2, Infinity, 0.5);
  assert.ok(!infDuration.success);
  assert.equal(infDuration.errors[0]?.cause, "infeasible");

  // Valid bracket at Number.MIN_VALUE leaves no representable interior double -> exhausted (undecided).
  const precisionBound = solveReboundFlight(
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 1, z: 0 },
    0,
    Number.MIN_VALUE,
    1,
  );
  assert.ok(!precisionBound.success);
  assert.equal(precisionBound.errors[0]?.cause, "exhausted");
  assert.equal(precisionBound.errors[0]?.termination, "exhausted");
  assert.equal(precisionBound.errors[0]?.solverWitness?.task, "reboundRootPrecision");
});

test("a spinning-up sphere inverts sliding and rolling tangential impacts", () => {
  for (const friction of [0, 0.01, 1]) {
    // A solid sphere loses at most 2/7 of its velocity to acquire rolling spin.
    const change = Math.min(2 / 7, friction * 1.5 * (1 + g / 4));
    const mark = { ...to, z: 0.25 + (1 - change) / 8 };
    const result = solveReboundFlight(from, mark, 2, 0.375, 0.5, { friction, gyration: 2 / 5 });
    assert.ok(result.success);
    assert.ok(vclose(result.value.velocity, { x: 0, y: -1, z: 1 }, rounding));

    const missingContact = solveReboundFlight(from, mark, 2, 0.375, 0.5);
    assert.ok(!missingContact.success);
    assert.equal(missingContact.errors[0]?.cause, "invalidInput");
    assert.equal(missingContact.errors[0]?.path, "contact");
  }
});
