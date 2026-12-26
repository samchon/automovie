import assert from "node:assert/strict";
import { it } from "vitest";

import { suspendGarment } from "./suspendGarment";

it("supports paired seams at shared placement levels", () => {
  const positions = Float64Array.from([1, 1, 3, 2, 3, 1, 2, 4, 4, 2]
    .flatMap((height) => [0, height, 0]));
  const levels = suspendGarment({ particles: [0, 0, 1, 2, 1, 2, 3, 4, 3, 4], seams: [
    { id: "lower", a: [0], b: [1], notches: [null] },
    { id: "left", a: [2, 3], b: [4, 5], notches: [null, null] },
    { id: "right", a: [6, 7], b: [8, 9], notches: [null, null] },
  ] }, positions, [[0, 1], [2, 4], [3, 5], [6, 8], [7, 9]]);
  assert.deepEqual(levels.map(({ particle, height }) => [particle, height]), [
    [0, 1], [1, 1], [2, 3], [4, 3], [3, 1.5], [5, 1.5], [6, 3], [8, 3], [7, 3], [9, 3],
  ]);
});

it("suspends all copies of a junction at one height in either seam order", (): void => {
  const positions = Float64Array.from([0, 0.002, 0.004].flatMap((height) => [0, height, 0]));
  const first = { id: "first", a: [0], b: [1], notches: [null] };
  const second = { id: "second", a: [1], b: [2], notches: [null] };
  const actual = [[first, second], [second, first]].map((seams) => {
    const topology = { seams, particles: [0, 0, 0] };
    return suspendGarment(topology, positions, [[0, 1, 2]]).sort((a, b) => a.particle - b.particle);
  });
  for (const levels of actual) {
    assert.deepEqual(levels.map(({ particle }) => particle), [0, 1, 2]);
    for (const { height } of levels) assert.ok(Math.abs(height - 0.002) < 1e-12, JSON.stringify(actual));
  }
});
