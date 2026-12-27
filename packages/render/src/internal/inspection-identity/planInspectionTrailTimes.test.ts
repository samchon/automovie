import assert from "node:assert/strict";
import { test } from "vitest";
import { planInspectionTrailTimes } from "./planInspectionTrailTimes";

test("samples whole ticks within the reach on both sides of the second", () => {
  assert.deepEqual(planInspectionTrailTimes({ request: { reach: 1, ticks: 2 }, seconds: 5, durationSeconds: 10 }), [4, 4.5, 5, 5.5, 6]);
});

test("clips the reach at the start and the end of the subject", () => {
  assert.deepEqual(planInspectionTrailTimes({ request: { reach: 2, ticks: 1 }, seconds: 0.5, durationSeconds: 1 }), [0, 0.5, 1]);
  assert.deepEqual(planInspectionTrailTimes({ request: { reach: 2, ticks: 2 }, seconds: 0.5, durationSeconds: 1 }), [0, 0.5, 1]);
});

test("shares its ticks with the next drawn second", () => {
  const at = (seconds: number): number[] =>
    planInspectionTrailTimes({ request: { reach: 0.5, ticks: 4 }, seconds, durationSeconds: 10 });
  assert.deepEqual(at(2.125), [1.75, 2, 2.125, 2.25, 2.5]);
  assert.deepEqual(at(2.1875), [1.75, 2, 2.1875, 2.25, 2.5]);
  assert.deepEqual(at(0), [0, 0.25, 0.5]);
  assert.deepEqual(at(10), [9.5, 9.75, 10]);
  // No tick lies within the reach.
  assert.deepEqual(planInspectionTrailTimes({ request: { reach: 0.125, ticks: 1 }, seconds: 2.5, durationSeconds: 10 }), [2.5]);
});

test("refuses a non-positive running time, a second outside it, a non-positive reach or rate and more samples than an array holds", () => {
  assert.throws(() => planInspectionTrailTimes({ request: { reach: 1, ticks: 1 }, seconds: 0, durationSeconds: 0 }), {
    message: "Trail running time 0 is not a positive number of seconds",
  });
  assert.throws(() => planInspectionTrailTimes({ request: { reach: 1, ticks: 1 }, seconds: 3, durationSeconds: 2 }), {
    message: "Trail second 3 is outside the subject's 2 seconds",
  });
  assert.throws(() => planInspectionTrailTimes({ request: { reach: 0, ticks: 1 }, seconds: 1, durationSeconds: 2 }), {
    message: "Trail reach 0 and ticks 1 are not positive numbers",
  });
  // Ten minutes at 60 Hz.
  assert.equal(planInspectionTrailTimes({ request: { reach: 300, ticks: 60 }, seconds: 300, durationSeconds: 600 }).length, 36_001);
  assert.throws(() => planInspectionTrailTimes({ request: { reach: 1, ticks: 1e12 }, seconds: 1, durationSeconds: 2 }), RangeError);
});
