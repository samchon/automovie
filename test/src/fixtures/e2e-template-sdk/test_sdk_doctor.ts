import assert from "node:assert/strict";
import {
  spawnSync,
  type SpawnSyncOptionsWithStringEncoding,
  type SpawnSyncReturns,
} from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as path from "node:path";

/**
 * Time one installed preflight from Node startup through exit. The subject's
 * own preflight line starts after imports and excludes CLI startup.
 */
export function test_sdk_doctor(): void {
  const root: string = process.cwd();
  const manifest: string = createRequire(path.join(root, "package.json")).resolve(
    "automovie/package.json",
  );
  const { bin }: { bin: { automovie: string } } = JSON.parse(
    readFileSync(manifest, "utf8"),
  );
  const entry: string = path.join(
    "test",
    "features",
    "sdk",
    "internal",
    "draft",
    "subjects.ts",
  );
  const executable: string = path.resolve(
    path.dirname(manifest),
    bin.automovie,
  );
  const args: string[] = [
    executable,
    "check",
    "--preflight",
    "--module",
    entry,
    "--subject",
    "moving",
  ];
  const options: SpawnSyncOptionsWithStringEncoding = {
    cwd: root,
    env: {
      ...process.env,
      NODE_OPTIONS: undefined,
      CHROME_PATH: path.join(root, "unavailable-chromium"),
    },
    encoding: "utf8",
    timeout: 20_000,
    windowsHide: true,
  };
  const start: number = performance.now();
  const result: SpawnSyncReturns<string> = spawnSync(
    process.execPath,
    args,
    options,
  );
  const elapsed: number = performance.now() - start;
  console.log(
    `Installed CLI preflight took ${elapsed.toFixed(1)} ms including startup.`,
  );
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.match(result.stdout, /^subject moving\r?$/mu);
  assert.match(result.stdout, /^preflight moving \d+\.\d ms\r?$/mu);
  console.log(result.stdout.trim());
  assert.ok(
    elapsed < 5_000,
    `Expected installed preflight under 5 s, got ${elapsed} ms`,
  );
}
