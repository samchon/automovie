import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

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

  const entry: string = path.join(
    "test",
    "features",
    "sdk",
    "internal",
    "draft",
    "subjects.ts",
  );
  const doctor: ILaunch = launch([
    "doctor",
    "--module",
    entry,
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

/** A launch still running after this many milliseconds hangs. */
const HANG: number = 20_000;

/** Run the installed command line and record the packages it loads. */
function launch(args: readonly string[]): ILaunch {
  const root: string = process.cwd();
  const manifest: string = createRequire(path.join(root, "package.json")).resolve(
    "automovie/package.json",
  );
  const { bin }: { bin: { automovie: string } } = JSON.parse(
    readFileSync(manifest, "utf8"),
  );
  const recorder: string = path.join(
    root,
    "test",
    "features",
    "sdk",
    "internal",
    "recordPackages.mts",
  );
  const folder: string = mkdtempSync(path.join(tmpdir(), "packages-"));
  try {
    const record: string = path.join(folder, "packages.json");
    const start: number = performance.now();
    const result: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      [
        "--import",
        pathToFileURL(recorder).href,
        path.resolve(path.dirname(manifest), bin.automovie),
        ...args,
      ],
      {
        cwd: root,
        env: {
          ...process.env,
          NODE_OPTIONS: undefined,
          CHROME_PATH: path.join(root, "unavailable-chromium"),
          RECORDED_PACKAGES: record,
        },
        encoding: "utf8",
        timeout: HANG,
        windowsHide: true,
      },
    );
    console.log(
      `automovie ${args[0]} took ${(performance.now() - start).toFixed(1)} ms including startup.`,
    );
    assert.ifError(result.error);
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
