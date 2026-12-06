import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compareLexicographic } from "./compareLexicographic";

describe("compareLexicographic", () => {
  const ascending = (x: number, y: number): number => Math.sign(x - y);

  // Rows as std::lexicographical_compare orders them: [a, b, a to b, b to a].
  const rows: readonly (readonly [readonly number[], readonly number[], number, number])[] = [
    [[], [], 0, 0],
    [[], [0], -1, 1],
    [[1, 2], [1, 2, 0], -1, 1],
    [[1, 2, 3], [1, 2, 3], 0, 0],
    [[1, 2, 3], [1, 3], -1, 1],
    [[2], [1, 9, 9], 1, -1],
    [[1, 2, 4], [1, 2, 3, 9], 1, -1],
  ];

  test("orders by the first differing entry, a prefix first", () => {
    for (const [a, b, forward, backward] of rows) {
      assert.equal(compareLexicographic(a, b, ascending), forward, `${a} vs ${b}`);
      assert.equal(compareLexicographic(b, a, ascending), backward, `${b} vs ${a}`);
    }
  });

  test("reads entries only up to the first difference", () => {
    const read: number[] = [];
    compareLexicographic([1, 2, 3, 4], [1, 5, 3, 4], (x: number, y: number): number => {
      read.push(x);
      return ascending(x, y);
    });
    assert.deepStrictEqual(read, [1, 2]);
  });

  test("orders entries by the order given", () => {
    const descending = (x: number, y: number): number => Math.sign(y - x);
    assert.equal(compareLexicographic([2, 0], [1, 9], descending), -1);
  });
});
