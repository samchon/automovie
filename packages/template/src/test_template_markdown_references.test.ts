import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";

import { repositoryRoot } from "../../../test/src/support/evidence/repositoryRoot";

/**
 * Installed instruction Markdown loses its reserved `@reference` source notes
 * outside code fences and keeps them inside fences.
 *
 * Scenarios:
 *
 * 1. A note paragraph between two blank lines is removed with one of them, and
 *    the same note inside a fenced example stays literal.
 */
export function test_template_markdown_references(): void {
  const root: string = repositoryRoot();
  const helper: string = path.join(
    root,
    "test/src/support/template/test_template_markdown_references.mjs",
  );
  const execution = spawnSync(
    process.execPath,
    ["--experimental-strip-types", helper, root],
    { encoding: "utf8" },
  );
  assert.equal(
    execution.status,
    0,
    `Markdown reference child failed:\n${execution.stdout}\n${execution.stderr}`,
  );
}
