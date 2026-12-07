import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { maximumBoundaryPassed } from "./maximumBoundaryPassed";

describe("maximumBoundaryPassed", (): void => {
  test("admits the boundary value only when inclusive", (): void => {
    assert.equal(maximumBoundaryPassed(17, { value: 17, inclusive: true }), true);
    assert.equal(maximumBoundaryPassed(17, { value: 17, inclusive: false }), false);
  });

  test("admits values under and refuses values over the boundary", (): void => {
    assert.equal(maximumBoundaryPassed(16.9, { value: 17, inclusive: false }), true);
    assert.equal(maximumBoundaryPassed(17.1, { value: 17, inclusive: true }), false);
  });
});
