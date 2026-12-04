import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { equalOrderedScalarRows } from "./equalOrderedScalarRows";

test("requires the same row count and an equal ordered sequence in each row", () => {
  const cases: readonly [number[][], number[][], boolean][] = [
    [[[0.5, 0.5]], [[0.5, 0.5]], true],
    [[[0.5, 0.5]], [[0.5]], false],
    [[[1]], [[1], [1]], false],
    [[[1, 0]], [[0, 1]], false],
  ];
  for (const [left, right, expected] of cases)
    assert.equal(equalOrderedScalarRows(left, right), expected);
});
