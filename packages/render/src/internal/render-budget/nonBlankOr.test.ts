import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nonBlankOr } from "./nonBlankOr";

describe("nonBlankOr", (): void => {
  test("keeps a value with any visible character, untrimmed", (): void => {
    assert.equal(nonBlankOr("scene", "fallback"), "scene");
    assert.equal(nonBlankOr("  scene ", "fallback"), "  scene ");
  });

  test("falls back for empty or whitespace-only values", (): void => {
    for (const value of ["", " ", "\t\n", " "])
      assert.equal(nonBlankOr(value, "fallback"), "fallback");
  });
});
