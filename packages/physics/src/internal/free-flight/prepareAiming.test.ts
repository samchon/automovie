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

test("a cycle needs the complete correction history, including contact order and rollback", () => {
  for (const dimensions of [3, 10]) {
    const shot = prepareAiming(new Array<number>(dimensions).fill(1));
    const a = new Array<number>(dimensions).fill(0);
    const b = a.slice();
    b[0] = 1;
    assert.equal(shot.visit(...a), -1);
    assert.equal(shot.visit(...b), -1);
    assert.equal(shot.visit(...a), 0);
    assert.equal(shot.visit(...b), 1);
    const hits = [{ solid: 4 }, { solid: 2 }];
    shot(a, b, hits);
    assert.equal(shot.visit(...a), -1);
    assert.equal(shot.visit(...a), 2);
    shot(a, b, [...hits].reverse());
    assert.equal(shot.visit(...a), -1);
    shot(a, b, hits);
    assert.equal(shot.visit(...a), 2);
    // A changed residual at the same aim supplies new secant information.
    const half = b.map((x) => x / 2);
    assert.equal(shot(b, half, hits)[0], 2);
    assert.equal(shot.visit(...a), -1);
    assert.equal(shot(a, b, hits)[0], 1.5);
    assert.equal(shot.visit(...a), 0);
    assert.equal(shot.visit(-0, ...a.slice(1)), -1);
    assert.equal(prepareAiming([1]).visit(0), -1);
  }
});
test("a drag that grows with the speed is met in a few shots", (): void => {
  // The way is met at 13.82, where only 45 % of a further correction arrive. By the miss alone it takes 16 shots.
  assert.ok(shoot([10, 0], (aim) => Array.from(aim, (one) => one - 0.02 * one * Math.abs(one)), 1e-3) <= 6);
});

test("a mixed aim that does not miss by less is given up for the plain correction of the shot before it", (): void => {
  const aiming = prepareAiming([1]);
  assert.deepEqual([...aiming([0], [1])], [1]);
  // Half of the correction arrived, so the two shots ask for the whole rest at once.
  assert.deepEqual([...aiming([1], [0.5])], [2]);
  // That shot misses by more, so the aim is the one before it moved by its own miss.
  assert.deepEqual([...aiming([2], [-3])], [1.5]);
  // Neither the failed shot nor the one before it is mixed into the next correction.
  assert.deepEqual([...aiming([1.5], [0.25])], [1.75]);
});

test("a shot that rebounds off other solids than the one before it is corrected by its own miss alone", (): void => {
  for (const [first, second] of [
    [[{ solid: 0 }], [{ solid: 1 }]],
    [[], [{ solid: 0 }]],
    [[{ solid: 0 }], [{ solid: 0 }, { solid: 1 }]],
  ] as const) {
    const aiming = prepareAiming([1]);
    assert.deepEqual([...aiming([0], [1], first)], [1]);
    assert.deepEqual([...aiming([1], [0.5], second)], [1.5]);
  }
});

test("a shot that is met or misses as before asks for the plain correction", (): void => {
  const aiming = prepareAiming([1, 1]);
  assert.deepEqual([...aiming([1, 2], [0.5, 0])], [1.5, 2]);
  assert.deepEqual([...aiming([1.5, 2], [0.5, 0])], [2, 2]);
});
