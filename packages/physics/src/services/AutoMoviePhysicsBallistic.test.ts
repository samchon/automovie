import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsBallistic } from "./AutoMoviePhysicsBallistic";

test("descending roots include a launch on the floor and bound every launch in the box", (): void => {
  for (const length of [1 / 1024, 1, 1024])
    for (const time of [0.25, 1, 4]) {
      const speed: number = length / time;
      const gravity: number = 2 * speed / time;
      const floor: number = -length;
      const range = AutoMoviePhysicsBallistic.landingRange(floor, 2 * length, -speed, 2 * speed, floor, gravity);
      assert.equal(range.min, 0);
      assert.equal(range.max, 3 * time);
      for (const height of [floor, 0, length, 2 * length])
        for (const vertical of [-speed, 0, speed, 2 * speed]) {
          const hit: number = AutoMoviePhysicsBallistic.landingTime(height, vertical, floor, gravity);
          assert.ok(range.min <= hit && hit <= range.max);
          const state = AutoMoviePhysicsBallistic.step({ x: 0, y: height, z: 0 }, { x: speed, y: vertical, z: -speed }, hit, gravity);
          assert.ok(Math.abs(state.position.y - floor) <= length / 1024);
          assert.ok(state.velocity.y <= 0);
        }
    }
  assert.equal(AutoMoviePhysicsBallistic.landingTime(3, -2, 1, 0), 1);
  assert.equal(AutoMoviePhysicsBallistic.landingTime(3, 0, 1, 0), Infinity);
  assert.equal(AutoMoviePhysicsBallistic.landingTime(0, 1, 1, 0), 0);
  assert.equal(AutoMoviePhysicsBallistic.landingTime(1, -1e20, 0, 2), 1e-20);
  for (const scale of [1e-200, 1e200])
    assert.ok(Math.abs(AutoMoviePhysicsBallistic.landingTime(0, scale, 0, scale) - 2) <= 1 / 1024);
});

test("a stopped particle reads no vertical launch data and retains the horizontal landing", (): void => {
  let reads: number = 0;
  const initial = { x: 2, get y(): number { ++reads; return 3; }, z: -1 };
  const velocity = { x: -1, get y(): number { ++reads; return 2; }, z: 1 };
  assert.deepEqual(AutoMoviePhysicsBallistic.step(initial, velocity, 3, 2, 0), {
    position: { x: -1, y: 0, z: 2 }, velocity: { x: 0, y: 0, z: 0 },
  });
  assert.equal(reads, 0);
  assert.deepEqual(AutoMoviePhysicsBallistic.step(initial, velocity, 1, 2), {
    position: { x: 1, y: 4, z: 0 }, velocity: { x: -1, y: 0, z: 1 },
  });
  assert.equal(reads, 2);
});
