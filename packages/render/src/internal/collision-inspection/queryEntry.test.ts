import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { queryEntry } from "./queryEntry";

describe("queryEntry", (): void => {
  test("keeps the ordinal and the very coordinate arrays, and centres each axis", (): void => {
    const low: number[] = [-1, 0, 2];
    const high: number[] = [3, 0, 5];
    const entry = queryEntry(4, low, high);
    assert.equal(entry.ordinal, 4);
    assert.equal(entry.low, low);
    assert.equal(entry.high, high);
    assert.deepEqual(entry.centre, [1, 0, 3.5]);
  });

  test("halves before adding, so the centre of the widest finite box stays finite", (): void => {
    const entry = queryEntry(0, [Number.MAX_VALUE], [Number.MAX_VALUE]);
    assert.deepEqual(entry.centre, [Number.MAX_VALUE]);
  });
});
