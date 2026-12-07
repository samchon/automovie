import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { serializeWebVttIdentifier } from "./serializeWebVttIdentifier";

describe("serializeWebVttIdentifier", (): void => {
  test("returns a valid identifier verbatim", (): void => {
    assert.equal(serializeWebVttIdentifier("cue <1> & 2"), "cue <1> & 2");
  });

  test("refuses an identifier WebVTT cannot carry", (): void => {
    for (const value of ["", "a\nb", "a-->b"])
      assert.throws(
        () => serializeWebVttIdentifier(value),
        /must be non-empty and must not contain a line break or -->/,
      );
  });
});
