import assert from "node:assert/strict";
import { type SpawnSyncReturns, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { repositoryRoot } from "../internal/repositoryRoot";

/**
 * Read the CLI package's version from the executable.
 *
 * Scenarios:
 *
 * 1. `--version` from the workspace root prints the CLI package's version.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the command and the package whose version it reports.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the executable in Node and checks its status and stdout.
 * @evidence contracts/development/testing.md#independent-expectations Reads the expected version from the CLI manifest at its repository path, independent of the executable's lookup.
 */
export function test_cli_command_version(): void {
  const root: string = repositoryRoot();
  const ttsc: string = createRequire(
    path.join(root, "test/package.json"),
  ).resolve("ttsc/package.json");
  const runner: { bin: { ttsx: string } } = JSON.parse(
    readFileSync(ttsc, "utf8"),
  );
  const manifest: { version: string } = JSON.parse(
    readFileSync(path.join(root, "packages/cli/package.json"), "utf8"),
  );
  const result: SpawnSyncReturns<string> = spawnSync(
    process.execPath,
    [
      path.join(path.dirname(ttsc), runner.bin.ttsx),
      "--no-plugins",
      "-P",
      "packages/cli/tsconfig.json",
      "packages/cli/src/bin.ts",
      "--version",
    ],
    { cwd: root, encoding: "utf8", windowsHide: true, timeout: 60_000 },
  );
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, `${manifest.version}\n`);
}
