import { build } from "esbuild";
import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, test } from "node:test";

import { repositoryRoot } from "../../features/internal/repositoryRoot";
import { workspaceSourcePlugins } from "../../workspaceSourcePlugins.mts";

/*
 * The executable reads its version from the manifest beside its own source
 * folder, so only a separate Node process started on `bin.ts` shows the
 * entry, the exit code and the manifest lookup together. The entry is bundled
 * the way the unit runner bundles a suite: workspace sources keep their own
 * `__dirname`, and installed packages stay external.
 */
void describe("automovie --version", () => {
  void test("prints the CLI package's version and exits with 0", async () => {
    const root: string = repositoryRoot();
    const folder: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-cli-version-"),
    );
    try {
      const executable: string = path.join(folder, "automovie.mjs");
      await build({
        entryPoints: [path.join(root, "packages", "cli", "src", "bin.ts")],
        outfile: executable,
        bundle: true,
        format: "esm",
        platform: "node",
        target: "node22",
        logLevel: "silent",
        plugins: workspaceSourcePlugins,
        banner: {
          js: [
            'import { createRequire as __cliCreateRequire } from "node:module";',
            `const require = __cliCreateRequire(${JSON.stringify(path.join(root, "packages", "cli", "package.json"))});`,
          ].join("\n"),
        },
      });
      const result: SpawnSyncReturns<string> = spawnSync(
        process.execPath,
        [executable, "--version"],
        { cwd: root, encoding: "utf8", windowsHide: true, timeout: 60_000 },
      );
      const manifest: { version: string } = JSON.parse(
        fs.readFileSync(path.join(root, "packages", "cli", "package.json"), "utf8"),
      );
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, `${manifest.version}\n`);
    } finally {
      fs.rmSync(folder, { recursive: true });
    }
  });
});
