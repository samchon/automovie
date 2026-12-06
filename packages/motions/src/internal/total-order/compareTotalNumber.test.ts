import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compareTotalNumber } from "./compareTotalNumber";

describe("compareTotalNumber", () => {
  // IEEE 754-2019 §5.10 totalOrder over finite values, smallest first.
  const ascending: readonly number[] = [
    -Infinity,
    -Number.MAX_VALUE,
    -1,
    -Number.MIN_VALUE,
    -0,
    0,
    Number.MIN_VALUE,
    1,
    Number.MAX_VALUE,
    Infinity,
  ];

  test("orders every pair of the ascending sequence by its position", () => {
    for (let i: number = 0; i < ascending.length; ++i)
      for (let j: number = 0; j < ascending.length; ++j)
        assert.equal(
          compareTotalNumber(ascending[i]!, ascending[j]!),
          Math.sign(i - j),
          `${Object.is(ascending[i], -0) ? "-0" : ascending[i]} vs ${Object.is(ascending[j], -0) ? "-0" : ascending[j]}`,
        );
  });

  test("puts negative zero strictly before positive zero, and reverses when exchanged", () => {
    assert.deepStrictEqual([compareTotalNumber(-0, 0), compareTotalNumber(0, -0)], [-1, 1]);
    assert.deepStrictEqual([compareTotalNumber(-0, -0), compareTotalNumber(0, 0)], [0, 0]);
  });

  test("sorts a shuffled list into the total order", () => {
    const shuffled: number[] = [1, -0, Infinity, -1, 0, -Infinity, 0.5, -0.5];
    const sorted: number[] = [...shuffled].sort(compareTotalNumber);
    assert.deepStrictEqual(
      sorted.map((x: number): string => (Object.is(x, -0) ? "-0" : String(x))),
      ["-Infinity", "-1", "-0.5", "-0", "0", "0.5", "1", "Infinity"],
    );
  });
});
