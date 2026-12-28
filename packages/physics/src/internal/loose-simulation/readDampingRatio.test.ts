import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readDampingRatio } from "./readDampingRatio";

/** Let a body of one kilogram run with one metre per second into a spring of one newton per metre, and read how fast it leaves. */
function leave(ratio: number): number {
  let [place, speed]: [number, number] = [0, 1];
  const step: number = 1 / 10_000;
  for (;;) {
    // The rule of the middle point.
    const [half, quick]: [number, number] = [place + (step / 2) * speed, speed - (step / 2) * (place + 2 * ratio * speed)];
    place += step * quick;
    speed -= step * (half + 2 * ratio * quick);
    if (place + 2 * ratio * speed <= 0) return -speed;
  }
}

/** Independent log-domain reference `g(ζ)` using factored `(1 - ζ)(1 + ζ)` outside `CRITICAL_BAND`. */
function referenceLogShare(ratio: number): number {
  const square: number = Math.abs((1 - ratio) * (1 + ratio));
  if (square < 1e-12) return -2;
  const root: number = Math.sqrt(square);
  let angle: number;
  if (ratio < 1) {
    angle = Math3.acos(ratio);
  } else if (ratio < 2) {
    const u: number = (ratio - 1) + root;
    const sum: number = 1 + u;
    angle = sum === 1 ? u : Math3.log(sum) * (u / (sum - 1));
  } else {
    angle = Math3.log(ratio + root);
  }
  return (-2 * ratio * angle) / root;
}

/** Independent 55-step reference bisection solving `g(ζ) = ln(e)` over `[0, 4]`. */
function referenceBisection(restitution: number): number {
  if (restitution >= 1) return 0;
  const wanted: number = Math.max(1 / 32, restitution);
  const target: number = Math3.log(wanted);
  if (target === -2) return 1;
  let low: number = 0;
  let high: number = 4;
  for (let i: number = 0; i < 55; ++i) {
    const mid: number = 0.5 * (low + high);
    if (referenceLogShare(mid) > target) low = mid;
    else high = mid;
  }
  return 0.5 * (low + high);
}

test("a damped spring returns the share of the speed that is asked for", (): void => {
  for (const share of [0.9, 0.5, 0.2, Math.exp(-2), 0.05]) {
    const found: number = leave(readDampingRatio(share));
    assert.ok(Math.abs(found - share) < 1e-3, `${found} instead of ${share}`);
  }
  assert.equal(readDampingRatio(1), 0);
  assert.ok(leave(readDampingRatio(0)) < 0.032, "as good as nothing");
});

test("damping ratio matches reference within derived restitution tolerance across all regimes and boundaries", (): void => {
  const critical: number = Math3.exp(-2);
  const cases: readonly number[] = [
    0,
    1 / 32,
    0.05,
    critical - 1e-12,
    critical,
    critical + 1e-12,
    0.2,
    0.5,
    0.9,
    1 - 1e-12,
    1,
  ];
  // Derived from 1 mm rebound displacement over 1 m/s x 1 s (1e-3 restitution tolerance), with 500x solver margin (2e-6).
  const ratioTolerance: number = 2e-6;
  let previous: number = Infinity;
  for (const e of cases) {
    const expected: number = referenceBisection(e);
    const actual: number = readDampingRatio(e);
    assert.ok(
      Math.abs(actual - expected) < ratioTolerance,
      `e=${e}: actual=${actual}, expected=${expected}, diff=${Math.abs(actual - expected)}`,
    );
    if (e > 1 / 32) {
      assert.ok(actual < previous, `expected strict decrease at e=${e}: ${actual} vs ${previous}`);
    }
    previous = actual;
    if (e >= 1 / 32 && e < 1) {
      const forward: number = Math3.exp(referenceLogShare(actual));
      assert.ok(
        Math.abs(forward - e) < ratioTolerance,
        `e=${e}: forward residual ${Math.abs(forward - e)}`,
      );
    }
  }
  // Exact boundary values and floor parity.
  assert.ok(Object.is(readDampingRatio(0), readDampingRatio(1 / 32)));
  assert.ok(Object.is(readDampingRatio(-0.5), readDampingRatio(1 / 32)));
  assert.equal(readDampingRatio(critical), 1);
  assert.ok(Object.is(readDampingRatio(1), 0));
  assert.ok(Object.is(readDampingRatio(1.5), 0));
});
