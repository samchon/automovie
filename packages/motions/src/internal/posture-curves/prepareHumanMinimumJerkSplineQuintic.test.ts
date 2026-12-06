import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanMinimumJerkSplineQuintic } from "./prepareHumanMinimumJerkSplineQuintic";

test("reproduces the quintic its boundary derivatives come from", () => {
  // t^5 and (1 + t)^2 at 0 s and 2 s; three quarters of the way is 1.5 s.
  const polynomial: (u: number) => number[] = prepareHumanMinimumJerkSplineQuintic(
    [0, 1],
    [32, 9],
    [0, 2],
    [80, 6],
    [0, 2],
    [160, 2],
    2,
  );
  assert.deepEqual(polynomial(0.75), [243 / 32, 25 / 4]);
});

test("is halfway at the middle of a rest-to-rest interval", () => {
  // The minimum-jerk profile 10u^3 - 15u^4 + 6u^5 is 1/2 at u = 1/2.
  const [middle]: number[] = prepareHumanMinimumJerkSplineQuintic([0], [1], [0], [0], [0], [0], 2)(0.5);
  assert.ok(Math.abs(middle! - 0.5) <= 1e-15);
});
