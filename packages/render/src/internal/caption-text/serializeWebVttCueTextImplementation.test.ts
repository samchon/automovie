import assert from "node:assert/strict";
import { test } from "vitest";
import { serializeWebVttCueTextImplementation } from "./serializeWebVttCueTextImplementation";

test("escapes cue text and preserves blank lines inside a cue", () => {
  assert.equal(serializeWebVttCueTextImplementation("a < b\r\nc"), "a &lt; b\nc");
  assert.equal(serializeWebVttCueTextImplementation("a\n\nb"), "a\n<c></c>\nb");
});
