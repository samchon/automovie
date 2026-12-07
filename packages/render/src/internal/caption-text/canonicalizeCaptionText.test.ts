import assert from "node:assert/strict";
import { test } from "vitest";
import { canonicalizeCaptionText } from "./canonicalizeCaptionText";

test("normalizes line endings and control bytes while preserving tabs", () => {
  assert.equal(canonicalizeCaptionText("a\r\nb\rc"), "a\nb\nc");
  assert.equal(canonicalizeCaptionText("a\u0000b\u007fc"), "a b c");
  assert.equal(canonicalizeCaptionText("a\tb"), "a\tb");
});
