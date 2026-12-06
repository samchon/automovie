import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { preparePassed } from "./preparePassed";

test("passes from the first share to the last on a minimum-jerk share", () => {
  const passed: (ratio: number) => number = preparePassed(0.2, 0.6);
  assert.equal(passed(0), 0);
  assert.equal(passed(0.2), 0);
  // Half way the minimum-jerk share is one half.
  assert.ok(Math.abs(passed(0.4) - 0.5) <= 1e-12);
  assert.equal(passed(0.6), 1);
  assert.equal(passed(1), 1);
});

test("passes at once from the first share where the last is not after it", () => {
  const passed: (ratio: number) => number = preparePassed(0.5, 0.5);
  assert.equal(passed(0.49), 0);
  assert.equal(passed(0.5), 1);
  assert.equal(preparePassed(0.5, 0.3)(0.4), 0);
});
