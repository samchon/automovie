import { AutoMovieGeometryMath } from "@automovie/geometry";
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
    angle = AutoMovieGeometryMath.acos(ratio);
  } else if (ratio < 2) {
    const u: number = (ratio - 1) + root;
    const sum: number = 1 + u;
    angle = sum === 1 ? u : AutoMovieGeometryMath.log(sum) * (u / (sum - 1));
  } else {
    angle = AutoMovieGeometryMath.log(ratio + root);
  }
  return (-2 * ratio * angle) / root;
}

/** Independent 55-step reference bisection solving `g(ζ) = ln(e)` over `[0, 4]`. */
function referenceBisection(restitution: number): number {
  if (restitution >= 1) return 0;
  const wanted: number = Math.max(1 / 32, restitution);
  const target: number = AutoMovieGeometryMath.log(wanted);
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
  const critical: number = AutoMovieGeometryMath.exp(-2);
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
      const forward: number = AutoMovieGeometryMath.exp(referenceLogShare(actual));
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

test("verifies true forward floor/slope bounds and zero-iteration direct reversion across |ln(e)+2| <= 0.5 (#8663)", (): void => {
  // Forward counterexamples confirming true floor location (between 2.5 and 2.6, not 1.48),
  // upper bracket value at ζ = 4 (≈ 0.014091, not 0.0053), and zero-damping slope |de/dζ(0)| = π.
  const forward = (z: number): number => AutoMovieGeometryMath.exp(referenceLogShare(z));
  assert.ok(Math.abs(forward(1.48) - 0.077158) < 1e-5);
  assert.ok(Math.abs(forward(2.5) - 0.032744) < 1e-5);
  assert.ok(Math.abs(forward(2.6) - 0.030589) < 1e-5);
  assert.ok(Math.abs(forward(4) - 0.014091) < 1e-5);
  const floorZ: number = readDampingRatio(1 / 32);
  assert.ok(floorZ > 2.5 && floorZ < 2.6, `floor ratio ${floorZ} must lie in (2.5, 2.6)`);
  const slopeAtZero: number = (1 - forward(1e-7)) / 1e-7;
  assert.ok(Math.abs(slopeAtZero - Math.PI) < 1e-5, `|de/dζ(0)|=${slopeAtZero} vs π`);

  // Seam neighbors and interior band accuracy against 55-step bisection oracle.
  const lowEdge: number = AutoMovieGeometryMath.exp(-2.5);
  const highEdge: number = AutoMovieGeometryMath.exp(-1.5);
  const seams: readonly number[] = [
    lowEdge - 1e-12,
    lowEdge,
    lowEdge + 1e-12,
    AutoMovieGeometryMath.exp(-2) - 1e-9,
    AutoMovieGeometryMath.exp(-2),
    AutoMovieGeometryMath.exp(-2) + 1e-9,
    highEdge - 1e-12,
    highEdge,
    highEdge + 1e-12,
  ];
  let prev: number = Infinity;
  for (const e of seams) {
    const z: number = readDampingRatio(e);
    const ref: number = referenceBisection(e);
    assert.ok(Math.abs(z - ref) < 2e-6, `seam e=${e}: z=${z} vs ref=${ref}`);
    assert.ok(z < prev, `monotonicity lost at seam e=${e}`);
    prev = z;
  }

  // Count actual Newton iterations on N and 2N distinct interior inputs vs outside-band controls.
  for (const count of [16, 32]) {
    let interiorIters: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const d: number = -0.49 + (0.98 * i) / (count - 1);
      const e: number = AutoMovieGeometryMath.exp(d - 2);
      const z: number = readDampingRatio(e, () => {
        ++interiorIters;
      });
      const ref: number = referenceBisection(e);
      assert.ok(Math.abs(z - ref) < 2e-6, `interior d=${d}: z=${z} vs ref=${ref}`);
    }
    assert.equal(interiorIters, 0, `N=${count} interior band must take 0 Newton iterations`);

    let exteriorIters: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const e: number = i % 2 === 0
        ? 0.035 + (0.04 * i) / count
        : 0.3 + (0.65 * i) / count;
      const z: number = readDampingRatio(e, () => {
        ++exteriorIters;
      });
      const ref: number = referenceBisection(e);
      assert.ok(Math.abs(z - ref) < 2e-6, `exterior e=${e}: z=${z} vs ref=${ref}`);
    }
    assert.ok(exteriorIters >= count, `N=${count} exterior controls must exercise Newton solver (got ${exteriorIters})`);
  }
});
