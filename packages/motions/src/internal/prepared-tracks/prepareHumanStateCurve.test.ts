import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanStateCurve } from "./prepareHumanStateCurve";

/**
 * A plan over [0, 2] read through the given states; its declared profile is
 * never read by the curve.
 */
function plan(at: (t: number) => IAutoMovieMotionProfile.IState): IAutoMovieMotionProfile.IPlan {
  return {
    profile: { type: "minimum-jerk", from: 0, to: 1, start: 0, end: 2 },
    start: 0,
    end: 2,
    at,
  };
}

test("reproduces a quintic exactly from its end states", () => {
  // x = t⁵ on [0, 2]: the quintic Hermite segment is x itself, [0, 0, 0, 0, 0, 1].
  const curve = prepareHumanStateCurve(
    plan((t: number) => ({ value: t ** 5, rate: 5 * t ** 4, acceleration: 20 * t ** 3 })),
  )([0, 2]);
  assert.equal(curve.width, 1);
  assert.equal(curve.degree, 5);
  assert.deepEqual(curve.times, [0, 2]);
  [0, 0, 0, 0, 0, 1].forEach((expected: number, i: number) =>
    assert.ok(Math.abs(curve.coefficients[i]! - expected) <= 1e-12, `c${i}`),
  );
});

test("starts each segment from the state just after its knot", () => {
  // A step at t = 1: the second segment starts from the value after the step.
  const curve = prepareHumanStateCurve(
    plan((t: number) => ({ value: t <= 1 ? 0 : 1, rate: 0, acceleration: 0 })),
  )([0, 1, 2]);
  assert.equal(curve.coefficients.length, 12);
  assert.equal(curve.coefficients[0], 0);
  assert.equal(curve.coefficients[6], 1);
  // Constant on [1, 2]: every higher coefficient vanishes.
  assert.deepEqual(curve.coefficients.slice(7), [0, 0, 0, 0, 0]);
});
