import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { isMatrix } from "./isMatrix";

describe("isMatrix", (): void => {
  test("accepts exactly sixteen numbers", (): void => {
    assert.equal(isMatrix(new Array<number>(16).fill(0)), true);
  });

  test("refuses another length, a non-number entry and a non-array", (): void => {
    assert.equal(isMatrix(new Array<number>(15).fill(0)), false);
    assert.equal(isMatrix([...new Array<number>(15).fill(0), "1"]), false);
    assert.equal(isMatrix(null), false);
    assert.equal(isMatrix({ length: 16 }), false);
  });
});
