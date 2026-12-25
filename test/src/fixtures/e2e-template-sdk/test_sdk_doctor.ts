import assert from "node:assert/strict";
import type { SpawnSyncReturns } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

import { SDK_COMMAND_MODULES } from "./internal/SDK_COMMAND_MODULES";
import { sdkCommand } from "./internal/sdkCommand";

/**
 * Check a subject with the installed command line, which loads only what the
 * command uses.
 *
 * What a launch loads decides how fast it starts, so the packages are judged
 * and the time is only printed. The start loads the launcher and the host. The
 * preflight adds the subject and the renderer, and none of the tools that the
 * host keeps for commands that capture, encode or serve a page.
 */
export function test_sdk_doctor(): void {
  const help: ILaunch = launch(["--help"]);
  assert.deepEqual(help.packages, ["@automovie/host", "automovie"]);

  const doctor: ILaunch = launch([
    "doctor",
    "--module",
    path.join(SDK_COMMAND_MODULES, "draft", "subjects.ts"),
    "--subject",
    "moving",
  ]);
  console.log(doctor.output.trim());
  assert.match(doctor.output, /^subject moving\r?$/mu);
  assert.match(doctor.output, /^preflight moving \d+\.\d ms\r?$/mu);
  const drawing: ReadonlySet<string> = new Set([
    "@automovie/render",
    ...Object.keys(readManifest("@automovie/render").dependencies ?? {}),
  ]);
  const tools: string[] = Object.keys(readManifest("@automovie/host").peerDependencies ?? {})
    .filter((name: string): boolean => !drawing.has(name));
  assert.ok(tools.length > 0, "The host declares no tool of another command");
  assert.deepEqual(
    doctor.packages.filter((name: string): boolean => tools.includes(name)),
    [],
  );
}

/** The manifest fields that name the packages another one needs. */
interface IManifest {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** One finished launch of the installed command line. */
interface ILaunch {
  /** What it printed. */
  output: string;

  /** The installed packages it loaded. */
  packages: string[];
}

/** Run the installed command line and record the packages it loads. */
function launch(args: readonly string[]): ILaunch {
  const recorder: string = path.resolve(
    SDK_COMMAND_MODULES,
    "recordPackages.mts",
  );
  const folder: string = mkdtempSync(path.join(tmpdir(), "packages-"));
  try {
    const record: string = path.join(folder, "packages.json");
    const start: number = performance.now();
    const result: SpawnSyncReturns<string> = sdkCommand({
      args,
      browser: false,
      node: ["--import", pathToFileURL(recorder).href],
      env: { RECORDED_PACKAGES: record },
    });
    console.log(
      `automovie ${args[0]} took ${(performance.now() - start).toFixed(1)} ms including startup.`,
    );
    assert.equal(result.status, 0, result.stderr + result.stdout);
    return {
      output: result.stdout,
      packages: JSON.parse(readFileSync(record, "utf8")),
    };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

function readManifest(name: string): IManifest {
  return JSON.parse(
    readFileSync(path.resolve("node_modules", name, "package.json"), "utf8"),
  );
}
