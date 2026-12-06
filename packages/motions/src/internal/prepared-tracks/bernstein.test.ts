import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bernstein } from "./bernstein";

test("converts a quadratic's power coefficients to its Bernstein control values", () => {
  // p(u) = 1 + 4u − 2u²: control values p0, p0 + p1 / 2, p0 + p1 + p2.
  const powers: readonly number[] = [1, 4, -2];
  assert.deepEqual([0, 1, 2].map((i) => bernstein(powers, 2, i)), [1, 3, 3]);
});

test("ends at the polynomial's values at both ends for any degree", () => {
  // p(u) = 2 − u + 3u² − u³ + 0.5u⁴ + u⁵: p(0) = 2, p(1) = 4.5.
  const powers: readonly number[] = [2, -1, 3, -1, 0.5, 1];
  assert.equal(bernstein(powers, 5, 0), 2);
  assert.ok(Math.abs(bernstein(powers, 5, 5) - 4.5) <= 1e-15);
});

test("reproduces a line's values at evenly spaced control points", () => {
  // A line's Bernstein control values sit on the line at u = i / n.
  const powers: readonly number[] = [0.5, 2, 0, 0];
  for (let i: number = 0; i <= 3; ++i)
    assert.ok(Math.abs(bernstein(powers, 3, i) - (0.5 + (2 * i) / 3)) <= 1e-15);
});
