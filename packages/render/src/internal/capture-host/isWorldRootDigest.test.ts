import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { isWorldRootDigest } from "./isWorldRootDigest";

describe("isWorldRootDigest", (): void => {
  test("admits sixty-four lowercase hex digits", (): void => {
    assert.equal(isWorldRootDigest("0123456789abcdef".repeat(4)), true);
  });

  test("refuses other lengths, uppercase, prefixes and non-strings", (): void => {
    assert.equal(isWorldRootDigest("a".repeat(63)), false);
    assert.equal(isWorldRootDigest("a".repeat(65)), false);
    assert.equal(isWorldRootDigest("A".repeat(64)), false);
    assert.equal(isWorldRootDigest(`sha256:${"a".repeat(64)}`), false);
    assert.equal(isWorldRootDigest(64), false);
    assert.equal(isWorldRootDigest(null), false);
  });
});
