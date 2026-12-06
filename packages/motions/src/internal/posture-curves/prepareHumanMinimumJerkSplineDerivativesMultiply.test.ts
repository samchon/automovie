import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { PrepareHumanMinimumJerkSplineDerivativesBlock as Block } from "./PrepareHumanMinimumJerkSplineDerivativesBlock";
import { prepareHumanMinimumJerkSplineDerivativesMultiply } from "./prepareHumanMinimumJerkSplineDerivativesMultiply";

test("multiplies two blocks row by column", () => {
  const a: Block = [
    [1, 2],
    [3, 4],
  ];
  const b: Block = [
    [5, 6],
    [7, 8],
  ];
  assert.deepEqual(prepareHumanMinimumJerkSplineDerivativesMultiply(a, b), [
    [19, 22],
    [43, 50],
  ]);
});

test("keeps a block under the identity on either side", () => {
  const a: Block = [
    [2, -1],
    [0.5, 3],
  ];
  const identity: Block = [
    [1, 0],
    [0, 1],
  ];
  assert.deepEqual(prepareHumanMinimumJerkSplineDerivativesMultiply(a, identity), a);
  assert.deepEqual(prepareHumanMinimumJerkSplineDerivativesMultiply(identity, a), a);
});
