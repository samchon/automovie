import assert from "node:assert/strict";
import { test } from "vitest";
import { serializeWebVttSingleLineTextImplementation } from "./serializeWebVttSingleLineTextImplementation";

test("flattens control whitespace and escapes markup for single-line text", () => {
  assert.equal(serializeWebVttSingleLineTextImplementation("a\nb\tc"), "a b c");
  assert.equal(serializeWebVttSingleLineTextImplementation("<b>&</b>"), "&lt;b&gt;&amp;&lt;/b&gt;");
});
