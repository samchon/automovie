import type { IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareGarmentSleep } from "./prepareGarmentSleep";

/** Two triangles of cloth a metre apart along X. */
const topology: IAutoMovieGarmentTopology = {
  flat: [0, 1].flatMap((x) => [{ x, y: 0 }, { x: x + 0.1, y: 0 }, { x, y: 0.1 }]),
  panels: ["p", "p", "p", "p", "p", "p"], particles: [0, 1, 2, 3, 4, 5], indices: [0, 1, 2, 3, 4, 5],
  masses: [1, 1, 1, 1, 1, 1], seams: [], rims: [],
};
const cloth: Float64Array = Float64Array.from(topology.flat.flatMap(({ x, y }) => [x, 0, y]));
/** One face of a body below each of them. */
const body: Float64Array = Float64Array.from(topology.flat.flatMap(({ x, y }) => [x, -0.002, y]));
const shift = (row: Float64Array, from: number, to: number, y: number): Float64Array =>
  row.map((value, i) => i % 3 === 1 && i >= 3 * from && i < 3 * to ? value + y : value);

function asleep() {
  const sleep = prepareGarmentSleep({ topology, surfaces: [0, 1, 2, 3, 4, 5], reach: 0.003 });
  let steps: number = 0;
  while (!sleep.observe(cloth, 0.1)) assert.ok(++steps < 10);
  // The first look only sets where it lies, and half a second of stillness follows.
  assert.equal(steps, 5);
  return sleep;
}
const still = { positions: cloth, velocities: new Float64Array(18), from: body, to: body, moved: [], seconds: 0.1 };

test("a piece sleeps after half a second in one place, and nothing that lies still wakes it", () => {
  const sleep = asleep();
  assert.ok(sleep.asleep(0) && sleep.asleep(5));
  assert.equal(sleep.disturb(still), false);
  assert.ok(sleep.asleep(0) && sleep.asleep(5));
  const restless = prepareGarmentSleep({ topology, surfaces: [], reach: 0.003 });
  // Faster than the threshold, it leaves its ball every time.
  for (let step: number = 0; step < 20; ++step)
    assert.equal(restless.observe(shift(cloth, 0, 6, 0.02 * step), 0.1), false);
});

test("only the piece beside a surface that moves wakes, and so does one whose hold changes", () => {
  const sleep = asleep();
  assert.equal(sleep.disturb({ ...still, to: shift(body, 0, 3, 0.001) }), true);
  assert.deepEqual([sleep.asleep(0), sleep.asleep(3)], [false, true]);
  assert.equal(sleep.disturb({ ...still, moved: [4] }), true);
  assert.equal(sleep.asleep(3), false);
});

test("a piece that flies at a sleeping one wakes it", () => {
  const sleep = asleep();
  sleep.disturb({ ...still, moved: [0] });
  // It falls toward the second piece from above, and arrives within the step.
  const positions = cloth.slice();
  for (let i: number = 0; i < 9; i += 3) {
    positions[i]! += 1;
    positions[i + 1] = 0.5;
  }
  const velocities = new Float64Array(18);
  velocities[1] = -4;
  assert.equal(sleep.disturb({ ...still, positions, velocities }), false);
  assert.equal(sleep.disturb({ ...still, positions, velocities: velocities.map((v) => 2 * v) }), true);
  assert.equal(sleep.asleep(3), false);
});
