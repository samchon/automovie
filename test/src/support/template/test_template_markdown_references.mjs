import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.argv[2];
const references = await import(
  pathToFileURL(
    path.join(
      root,
      "packages/template/src/internal/scaffold/removeMarkdownReferences.ts",
    ),
  ).href
);

const notes = [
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
const notesExpected = [
  "before",
  "",
  "```md",
  "<!-- @reference fenced example -->",
  "```",
  "after",
  "",
].join("\n");
assert.equal(references.removeMarkdownReferences(notes), notesExpected);
