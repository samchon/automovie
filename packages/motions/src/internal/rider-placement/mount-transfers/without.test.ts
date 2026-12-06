import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { without } from "./without";

describe("without", () => {
  test("splits an interval around an obstruction inside it", () => {
    assert.deepEqual(without([0, 10], 3, 4), [
      [0, 3],
      [4, 10],
    ]);
  });

  test("keeps the uncovered end of an interval an obstruction overlaps", () => {
    assert.deepEqual(without([0, 10], -2, 4), [[4, 10]]);
    assert.deepEqual(without([0, 10], 7, 12), [[0, 7]]);
  });

  test("removes an interval an obstruction covers", () => {
    assert.deepEqual(without([2, 5], 2, 5), []);
    assert.deepEqual(without([2, 5], 1, 6), []);
  });

  test("keeps an interval an obstruction only touches or misses", () => {
    const range = [2, 5] as const;
    assert.equal(without(range, 5, 9)[0], range);
    assert.equal(without(range, -1, 2)[0], range);
    assert.equal(without(range, 6, 9)[0], range);
  });
});
