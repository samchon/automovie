import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanKnotTimingExcessSnap } from "./prepareHumanKnotTimingExcessSnap";

/** A quintic in its own share s = t / T, by its coefficients. */
function quintic(c: readonly number[], T: number): (t: number) => number {
  return (t: number): number => {
    const s: number = t / T;
    return c.reduce((sum: number, k: number, i: number): number => sum + k * s ** i, 0);
  };
}

/** The fourth central difference, an exact fourth derivative of a quintic up to h². */
function fourth(f: (t: number) => number, t: number, h: number): number {
  return (
    (f(t - 2 * h) - 4 * f(t - h) + 6 * f(t) - 4 * f(t + h) + f(t + 2 * h)) /
    h ** 4
  );
}

test("reads the fourth derivative in seconds of a quintic in its share", () => {
  const c: number[] = [0.3, -1, 2, 0.5, -4, 3];
  const T: number = 1.6;
  const snap: (t: number) => number = prepareHumanKnotTimingExcessSnap(c, T);
  const f: (t: number) => number = quintic(c, T);
  for (const t of [0, 0.4, 0.8, 1.44]) {
    const numeric: number = Math.abs(fourth(f, t, 1e-2));
    assert.ok(
      Math.abs(snap(t) - numeric) <= 1e-4 * Math.max(1, numeric),
      `${snap(t)} against ${numeric} at ${t} s`,
    );
  }
});

test("scales as the inverse fourth power of the duration", () => {
  const c: number[] = [0, 0, 0, 0, 1, 0];
  assert.equal(prepareHumanKnotTimingExcessSnap(c, 1)(0.5), 24);
  assert.equal(prepareHumanKnotTimingExcessSnap(c, 2)(0.5), 1.5);
});

test("reads a magnitude through the sign change of a linear snap", () => {
  // 24 c4 + 120 c5 s with c4 = 5, c5 = -2: zero at s = 1/2, 120 at s = 0
  // and 120 again, negated, at s = 1.
  const snap: (s: number) => number = prepareHumanKnotTimingExcessSnap(
    [0, 0, 0, 0, 5, -2],
    1,
  );
  assert.equal(snap(0), 120);
  assert.equal(snap(0.5), 0);
  assert.equal(snap(1), 120);
});
