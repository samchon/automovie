import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAiming } from "./prepareAiming";

/** Shoot until the miss is met and count the shots. */
function shoot(target: readonly number[], arrive: (aim: Float64Array) => readonly number[], met: number): number {
  const aiming = prepareAiming(target.map(() => 1 / met));
  let aim: Float64Array = Float64Array.from(target);
  for (let shots = 1; shots < 100; ++shots) {
    const miss: Float64Array = Float64Array.from(arrive(aim), (one, k) => target[k]! - one);
    if (Math.sqrt(miss.reduce((sum, one) => sum + one * one, 0)) <= met) return shots;
    aim = aiming(aim, miss);
  }
  return Infinity;
}

test("the third shot meets what loses an even share of its way", (): void => {
  // By the miss alone each shot would leave a third of it, so a millimetre of 9 m would take nine shots.
  assert.equal(shoot([9, 3, 0], (aim) => Array.from(aim, (one) => (2 * one) / 3), 1e-3), 3);
  // Where more than twice the way is made each miss would grow.
  assert.equal(shoot([1, 2], (aim) => Array.from(aim, (one) => 2.5 * one), 1e-9), 3);
});

test("a drag that grows with the speed is met in a few shots", (): void => {
  // The way is met at 13.82, where only 45 % of a further correction arrive. By the miss alone it takes 16 shots.
  assert.ok(shoot([10, 0], (aim) => Array.from(aim, (one) => one - 0.02 * one * Math.abs(one)), 1e-3) <= 6);
});

test("a shot that is met or misses as before asks for the plain correction", (): void => {
  const aiming = prepareAiming([1, 1]);
  assert.deepEqual([...aiming([1, 2], [0.5, 0])], [1.5, 2]);
  assert.deepEqual([...aiming([1.5, 2], [0.5, 0])], [2, 2]);
});
