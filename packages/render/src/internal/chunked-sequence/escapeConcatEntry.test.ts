import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { escapeConcatEntry } from "./escapeConcatEntry";

describe("escapeConcatEntry", (): void => {
  test("leaves a name without an apostrophe unchanged", (): void => {
    assert.equal(escapeConcatEntry("chunk_0001.mp4"), "chunk_0001.mp4");
  });

  test("closes the quote, emits an escaped quote and reopens it for each apostrophe", (): void => {
    assert.equal(escapeConcatEntry("it's.mp4"), "it'\\''s.mp4");
    assert.equal(escapeConcatEntry("''"), "'\\'''\\''");
  });
});
