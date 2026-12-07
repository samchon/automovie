import assert from "node:assert/strict";
import { test } from "vitest";
import { escapeWebVttText } from "./escapeWebVttText";

test("escapes markup and existing entities while preserving quotes", () => {
  assert.equal(escapeWebVttText("a<b>&c"), "a&lt;b&gt;&amp;c");
  assert.equal(escapeWebVttText("&lt;"), "&amp;lt;");
  assert.equal(escapeWebVttText("Hi 'x' \"y\""), "Hi 'x' \"y\"");
});
