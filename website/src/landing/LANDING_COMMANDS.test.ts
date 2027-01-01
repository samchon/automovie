import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "vitest";

import { LANDING_COMMANDS, LANDING_STEPS, SETUP_COMMANDS } from "./LANDING_COMMANDS";

/** The first fenced code block of a Markdown or MDX page, split into lines. */
function firstCodeBlock(file: string, language: string): string[] {
  const text: string = readFileSync(file, "utf8");
  const match = new RegExp("^```" + language + "\\r?\\n([\\s\\S]*?)^```\\s*$", "mu").exec(text);
  assert.ok(match, `${file} has a ${language} block`);
  return match[1]!.split(/\r?\n/u).filter((line: string): boolean => line.length > 0);
}

test("the landing copy commands match the setup guide sequence and the CLI readme", (): void => {
  const setup: string[] = firstCodeBlock(
    join(__dirname, "../content/docs/setup/index.mdx"),
    "text",
  );
  assert.deepEqual(setup, [...SETUP_COMMANDS]);
  assert.deepEqual([...LANDING_STEPS], [
    LANDING_COMMANDS.create,
    LANDING_COMMANDS.enter,
    LANDING_COMMANDS.install,
  ]);
  assert.deepEqual(SETUP_COMMANDS.slice(0, LANDING_STEPS.length), [...LANDING_STEPS]);
  const readme: string[] = firstCodeBlock(
    join(__dirname, "../../../packages/cli/README.md"),
    "powershell",
  );
  const normalized: string[] = readme.map((line: string): string =>
    line === "Set-Location my-film" ? LANDING_COMMANDS.enter : line);
  assert.deepEqual(normalized, [
    LANDING_COMMANDS.create,
    LANDING_COMMANDS.enter,
    LANDING_COMMANDS.install,
    "pnpm exec automovie --help",
    LANDING_COMMANDS.dev,
  ]);
  const landingSource: string = readFileSync(join(__dirname, "Landing.tsx"), "utf8");
  assert.match(landingSource, /LANDING_STEPS\.map\(\(command: string\) => \(\s*<CopyCommand key=\{command\} command=\{command\} \/>\s*\)\)/u);
  assert.match(landingSource, /<CopyCommand command=\{LANDING_COMMANDS\.create\} \/>/u);
});
