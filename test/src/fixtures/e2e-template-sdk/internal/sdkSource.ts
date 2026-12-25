import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs";

/**
 * Assert that a finding leads to the declaration that the author wrote.
 *
 * No case states a position. The production's loader writes it, with the file as seen from the
 * production's root, where the tests run.
 *
 * @param declares What the declaration at that place states first, such as its id.
 */
export function sdkSource(
  source: IAutoMovieCompilerLocation | undefined,
  declares: string,
): void {
  assert.ok(source, `The finding does not say where ${declares} is`);
  const text: string = fs.readFileSync(source.file, "utf8")
    .split(/\r?\n/u)
    .slice(source.line - 1)
    .join("\n")
    .slice(source.column - 1);
  assert.match(text, /^\{/u, `${source.file}:${source.line}:${source.column}`);
  assert.ok(
    text.slice(1).trimStart().startsWith(declares),
    `${source.file}:${source.line} is not where ${declares} is`,
  );
}
