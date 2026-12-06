import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compareAbsentFirst } from "./compareAbsentFirst";

describe("compareAbsentFirst", () => {
  const descending = (x: number, y: number): number => Math.sign(y - x);

  test("puts an absent value before any present one, and reverses when exchanged", () => {
    assert.deepStrictEqual(
      [
        compareAbsentFirst(undefined, -Infinity, descending),
        compareAbsentFirst(-Infinity, undefined, descending),
        compareAbsentFirst<number>(undefined, undefined, descending),
      ],
      [-1, 1, 0],
    );
  });

  test("orders present values by the order given, not by their own", () => {
    // Descending: 2 before 1.
    assert.deepStrictEqual(
      [compareAbsentFirst(2, 1, descending), compareAbsentFirst(1, 2, descending)],
      [-1, 1],
    );
  });

  test("never calls the order when either value is absent", () => {
    let calls: number = 0;
    const counted = (x: number, y: number): number => {
      ++calls;
      return x - y;
    };
    compareAbsentFirst(undefined, 1, counted);
    compareAbsentFirst(1, undefined, counted);
    compareAbsentFirst<number>(undefined, undefined, counted);
    assert.equal(calls, 0);
  });
});
