import assert from "node:assert/strict";
import { it } from "vitest";

import type { IGarmentDistance } from "./IGarmentDistance";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import { suspendGarment } from "./suspendGarment";

it("supports paired seams at shared placement levels", () => {
  const positions = Float64Array.from([1, 1, 3, 2, 3, 1, 2, 4, 4, 2]
    .flatMap((height) => [0, height, 0]));
  const levels = suspendGarment({ particles: [0, 0, 1, 2, 1, 2, 3, 4, 3, 4], seams: [
    { id: "lower", a: [0], b: [1], notches: [null] },
    { id: "left", a: [2, 3], b: [4, 5], notches: [null, null] },
    { id: "right", a: [6, 7], b: [8, 9], notches: [null, null] },
  ] }, positions, [[0, 1], [2, 4], [3, 5], [6, 8], [7, 9]], [], 0.001);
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
    return suspendGarment(topology, positions, [[0, 1, 2]], [], 0.001).sort((a, b) => a.particle - b.particle);
  });
  for (const levels of actual) {
    assert.deepEqual(levels.map(({ particle }) => particle), [0, 1, 2]);
    for (const { height } of levels) assert.ok(Math.abs(height - 0.002) < 1e-12, JSON.stringify(actual));
  }
});

it("lets go of a seam only where something stands between its copies at their height", (): void => {
  /** An octahedron whose corners stand 0.1 from its middle at the origin. */
  const block: IGarmentDistance = prepareGarmentDistance({
    positions: [0.1, 0, 0, -0.1, 0, 0, 0, 0.1, 0, 0, -0.1, 0, 0, 0, 0.1, 0, 0, -0.1],
    indices: [4, 0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 5, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3],
  }, false);
  /** Two copies at some heights, before and behind the block, and one more behind it. */
  function held(heights: readonly number[], x: number, near: number): number {
    const positions = Float64Array.from(heights.flatMap((height, i) => [x, height, i ? -0.2 : 0.2]));
    const copies: number[] = heights.map((_, i) => i);
    return suspendGarment({
      particles: copies.map(() => 0),
      seams: copies.slice(1).map((copy) => ({ id: String(copy), a: [copy - 1], b: [copy], notches: [null] })),
    }, positions, [copies], [block], near).length;
  }
  // Above, below and beside the block both copies meet. Through it they cannot, wherever it is entered.
  assert.deepEqual([held([0.11, 0.11], 0, 0.001), held([-0.11, -0.11], 0, 0.001), held([0, 0], 0.11, 0.001)], [2, 2, 2]);
  assert.deepEqual([held([0, 0], 0, 0.001), held([0.05, 0.05], 0, 0.001), held([-0.05, -0.05], 0.03, 0.001)], [0, 0, 0]);
  // The common height counts and not that of each copy, and all copies of a junction go together.
  assert.deepEqual([held([0.2, -0.2], 0, 0.001), held([0.2, 0.1, 0.1], 0, 0.001), held([0.1, 0, 0], 0, 0.001)], [0, 3, 0]);
  // 1 mm below the tip the way lies within the block by 1 mm over the root of three.
  assert.deepEqual([held([0.099, 0.099], 0, 0.0007), held([0.099, 0.099], 0, 0.0003)], [2, 0]);
});

it("releases a seam whose horizontal chord enters an obstacle's raised clearance band without overshooting clear chords", (): void => {
  const block: IGarmentDistance = prepareGarmentDistance({
    positions: [0.1, 0, 0, -0.1, 0, 0, 0, 0.1, 0, 0, -0.1, 0, 0, 0, 0.1, 0, 0, -0.1],
    indices: [4, 0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 5, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3],
  }, false);
  let calls: number = 0;
  const counted: IGarmentDistance = (point) => {
    ++calls;
    return block(point);
  };
  const topology = {
    particles: [0, 0],
    seams: [{ id: "crest", a: [0], b: [1], notches: [null] }],
  };
  // Height 0.101 lies 1 mm above the octahedron's tip: clear of the raw surface,
  // but inside a 2.5 mm raised obstacle + cloth clearance band.
  const grazing = Float64Array.of(0, 0.101, 0.2, 0, 0.101, -0.2);
  assert.equal(suspendGarment(topology, grazing, [[0, 1]], [counted], 0.00025, [0.0025]).length, 0);
  // Height 0.104 clears the 2.5 mm band and retains both assembly height holds.
  calls = 0;
  const cleared = Float64Array.of(0, 0.104, 0.2, 0, 0.104, -0.2);
  const kept = suspendGarment(topology, cleared, [[0, 1]], [counted], 0.00025, [0.0025]);
  assert.equal(kept.length, 2);
  // Far above the tip, one sphere-trace query certifies the entire chord without extra steps.
  calls = 0;
  const high = Float64Array.of(0, 0.6, 0.05, 0, 0.6, -0.05);
  assert.equal(suspendGarment(topology, high, [[0, 1]], [counted], 0.00025, [0.0025]).length, 2);
  assert.equal(calls, 1);
  // An endpoint itself lying inside the clearance band is still caught.
  const endpointGrazing = Float64Array.of(0, 0.101, 0.02, 0, 0.101, 0);
  assert.equal(suspendGarment(topology, endpointGrazing, [[0, 1]], [counted], 0.00025, [0.0025]).length, 0);
});
