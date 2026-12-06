import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanMinimumJerkSplineCyclicBlocked } from "./humanMinimumJerkSplineCyclicBlocked";

test("places each point's pair at its two columns and zero elsewhere", () => {
  assert.deepEqual(
    humanMinimumJerkSplineCyclicBlocked(6, [
      [0, [1, 2]],
      [2, [5, 6]],
    ]),
    [1, 2, 0, 0, 5, 6],
  );
});

test("sums pairs that fall on the same point", () => {
  assert.deepEqual(
    humanMinimumJerkSplineCyclicBlocked(4, [
      [1, [1, 2]],
      [1, [0.5, -2]],
    ]),
    [0, 0, 1.5, 0],
  );
  assert.deepEqual(humanMinimumJerkSplineCyclicBlocked(3, []), [0, 0, 0]);
});
