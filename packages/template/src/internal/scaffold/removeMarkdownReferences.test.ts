import assert from "node:assert/strict";
import { test } from "node:test";

import { removeMarkdownReferences } from "./removeMarkdownReferences.ts";

test("removes source notes and keeps identical fenced examples and spacing", () => {
  const source: string = [
    "before",
    "",
    "<!-- @reference authored note -->",
    "",
    "```md",
    "<!-- @reference fenced example -->",
    "```",
    "after",
    "",
  ].join("\n");
  const expected: string = [
    "before",
    "",
    "```md",
    "<!-- @reference fenced example -->",
    "```",
    "after",
    "",
  ].join("\n");
  assert.equal(removeMarkdownReferences(source), expected);
});
