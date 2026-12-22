import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareCushionSink } from "./prepareCushionSink";

/** Hertz of a landing mat under a jumper. */
const FREQUENCY: number = 1.2;
const PULSE: number = 2 * Math.PI * FREQUENCY;

test("a mat takes the touchdown speed and obeys a critically damped spring under weight", () => {
  const step: number = 1e-5;
  for (const speed of [0, 0.5, 5]) {
    const { at, rest } = prepareCushionSink(FREQUENCY, speed);
    assert.ok(nclose(at(0).depth, 0, 1e-12) && nclose(at(0).speed, speed, 1e-12));
    for (const second of [0.05, 0.2, 0.7]) {
      const state = at(second), before = at(second - step), after = at(second + step);
      assert.ok(nclose((after.depth - before.depth) / (2 * step), state.speed, 1e-7));
      assert.ok(nclose((after.speed - before.speed) / (2 * step),
        Gravity.STANDARD - 2 * PULSE * state.speed - PULSE * PULSE * state.depth, 1e-6));
    }
    assert.ok(nclose(at(5).depth, rest, 1e-9));
  }
});

test("the mat shears under level motion as a critically damped spring without weight", () => {
  const { drift } = prepareCushionSink(FREQUENCY, 3);
  const step: number = 1e-5;
  assert.deepEqual(drift(0), { seconds: 0, share: 1 });
  for (const second of [0.05, 0.3]) {
    const state = drift(second), before = drift(second - step), after = drift(second + step);
    assert.ok(nclose((after.seconds - before.seconds) / (2 * step), state.share, 1e-7));
    assert.ok(nclose((after.share - before.share) / (2 * step),
      -2 * PULSE * state.share - PULSE * PULSE * state.seconds, 1e-6));
  }
});

test("a fast body sinks to its deepest point once and settles from it, and a slow one only creeps down", () => {
  const fast = prepareCushionSink(FREQUENCY, 5);
  const depths: number[] = Array.from({ length: 4001 }, (_, i) => fast.at(i / 1000).depth);
  assert.ok(fast.deepest > fast.rest);
  assert.ok(nclose(Math.max(...depths), fast.deepest, 1e-5));
  const turn: number = depths.indexOf(Math.max(...depths));
  for (let i: number = 1; i < depths.length; ++i)
    assert.ok(i <= turn ? depths[i]! >= depths[i - 1]! : depths[i]! <= depths[i - 1]!);
  const slow = prepareCushionSink(FREQUENCY, 0.5);
  assert.equal(slow.deepest, slow.rest);
  assert.ok(slow.at(0.3).depth < slow.at(0.6).depth && slow.at(3).depth <= slow.rest);
});
