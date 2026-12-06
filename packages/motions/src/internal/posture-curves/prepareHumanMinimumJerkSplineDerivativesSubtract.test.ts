import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { PrepareHumanMinimumJerkSplineDerivativesBlock as Block } from "./PrepareHumanMinimumJerkSplineDerivativesBlock";
import { prepareHumanMinimumJerkSplineDerivativesSubtract } from "./prepareHumanMinimumJerkSplineDerivativesSubtract";

test("subtracts two blocks entry by entry", () => {
  const a: Block = [
    [5, 6],
    [7, 8],
  ];
  const b: Block = [
    [1, 2],
    [3, 4],
  ];
  assert.deepEqual(prepareHumanMinimumJerkSplineDerivativesSubtract(a, b), [
    [4, 4],
    [4, 4],
  ]);
  assert.deepEqual(prepareHumanMinimumJerkSplineDerivativesSubtract(b, a), [
    [-4, -4],
    [-4, -4],
  ]);
});
