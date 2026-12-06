import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareTurning } from "./prepareTurning";

test("holds no turn until the last share, then turns on a minimum-jerk share", () => {
  const turning: (ratio: number) => number = prepareTurning(0.6);
  assert.equal(turning(0), 0);
  assert.equal(turning(0.6), 0);
  // Half way through the turn's span the minimum-jerk share is one half.
  assert.ok(Math.abs(turning(0.8) - 0.5) <= 1e-12);
  assert.equal(turning(1), 1);
  assert.equal(turning(1.5), 1);
});

test("turns at once where the last share is the end", () => {
  const turning: (ratio: number) => number = prepareTurning(1);
  assert.equal(turning(0.99), 0);
  assert.equal(turning(1), 0);
  assert.equal(turning(1.01), 1);
});
