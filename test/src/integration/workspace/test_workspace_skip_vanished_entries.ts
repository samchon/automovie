import { TestValidator } from "@nestia/e2e";
import { build, type BuildFailure, type BuildResult } from "esbuild";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { skipVanishedEntries } from "../../skipVanishedEntries";

/**
 * The runner's build survives a selected test file deleted between selection
 * and build, and only that.
 *
 * Scenarios:
 *
 * 1. Two selected entries, one deleted before the build: the build succeeds,
 *    the kept entry is emitted with its exported test, and the deleted one's
 *    basename alone is reported as vanished.
 * 2. Every entry present: nothing is reported vanished.
 * 3. A present entry importing a file that does not exist still fails the
 *    build, and its import is not reported as a vanished entry.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the deleted entry, the untouched selection and the missing import that must stay an error.
 * @evidence contracts/development/testing.md#behavioral-verification Runs esbuild with the runner's bundling options (bundle, ESM, splitting, `outbase: "src"`) over a temporary tree and reads the build result, its emitted files and the vanished set.
 * @evidence contracts/development/testing.md#independent-expectations The authored tree fixes which files exist: `test_gone` was never written, so it alone may vanish, and `./missing` was never written, so importing it must fail.
 */
export async function test_workspace_skip_vanished_entries(): Promise<void> {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "vanished-"));
  try {
    const kept: string = path.join("src", "features", "a", "test_kept.ts");
    const gone: string = path.join("src", "features", "a", "test_gone.ts");
    const broken: string = path.join("src", "features", "a", "test_broken.ts");
    fs.mkdirSync(path.join(root, "src", "features", "a"), { recursive: true });
    fs.writeFileSync(
      path.join(root, kept),
      "export function test_kept(): void {}\n",
    );
    fs.writeFileSync(
      path.join(root, broken),
      'import { missing } from "./missing";\nexport function test_broken(): void { missing(); }\n',
    );
    const run = (
      entries: string[],
      vanished: Set<string>,
    ): Promise<BuildResult> =>
      build({
        absWorkingDir: root,
        entryPoints: entries,
        outdir: path.join(root, "bin"),
        outbase: "src",
        outExtension: { ".js": ".mjs" },
        bundle: true,
        splitting: true,
        format: "esm",
        platform: "node",
        write: false,
        logLevel: "silent",
        plugins: [skipVanishedEntries(root, vanished)],
      });

    // 1. One entry deleted before the build.
    const vanished: Set<string> = new Set();
    const result: BuildResult = await run([kept, gone], vanished);
    const emitted: string | undefined = result.outputFiles?.find((file) =>
      file.path.endsWith(`test_kept.mjs`),
    )?.text;
    TestValidator.equals(
      "only the deleted entry vanishes",
      [...vanished],
      ["test_gone"],
    );
    TestValidator.predicate(
      "the kept entry is built with its test",
      result.errors.length === 0 &&
        emitted !== undefined &&
        emitted.includes("test_kept"),
    );

    // 2. Every entry present.
    const none: Set<string> = new Set();
    await run([kept], none);
    TestValidator.equals("a full selection reports nothing", none.size, 0);

    // 3. A missing import stays an error.
    const unchanged: Set<string> = new Set();
    let failure: BuildFailure | null = null;
    try {
      await run([broken], unchanged);
    } catch (error: unknown) {
      if (!(error instanceof Error && "errors" in error)) throw error;
      failure = error as BuildFailure;
    }
    TestValidator.predicate(
      "a missing import still fails the build",
      failure !== null &&
        failure.errors.some((message) => message.text.includes("./missing")),
    );
    TestValidator.equals(
      "a missing import is not a vanished entry",
      unchanged.size,
      0,
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
