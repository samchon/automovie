import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { countIterableItems } from "./countIterableItems";

describe("countIterableItems", (): void => {
  test("counts every item an iterable yields", (): void => {
    assert.equal(countIterableItems([]), 0);
    assert.equal(countIterableItems(["a", "b", "c"]), 3);
    assert.equal(countIterableItems(new Set([1, 1, 2])), 2);
    // A string iterates by code point: the astral emoji is one item.
    assert.equal(countIterableItems("a😀"), 2);
  });
});
