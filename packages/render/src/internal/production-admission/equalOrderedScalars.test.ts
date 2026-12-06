import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { equalOrderedScalars } from "./equalOrderedScalars";
import type { OrderedScalar } from "./OrderedScalar";

test("compares scalar sequences by length, order and exact value", () => {
  type Scalars = readonly OrderedScalar[];
  const cases: readonly [Scalars, Scalars, boolean][] = [
    [["left", "right"], ["left", "right"], true],
    [["left", "right"], ["right", "left"], false],
    [["left", "right"], ["left"], false],
    [[1], ["1"], false],
    [[0], [-0], false],
  ];
  for (const [left, right, expected] of cases)
    assert.equal(equalOrderedScalars(left, right), expected);
});
