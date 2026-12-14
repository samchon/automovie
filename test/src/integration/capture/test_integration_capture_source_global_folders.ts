import { buildSync } from "esbuild";
import assert from "node:assert/strict";
import { execFileSync, spawnSync, type SpawnSyncReturns } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

/**
 * A capture's source digest follows SDK packages in the host's global module
 * folders.
 *
 * Node reads `NODE_PATH` once, when a process starts, into the folders every
 * `require.resolve.paths` lists, so only a separate process shows which global
 * folders the digest searches. Each child runs the CLI's digest on the same
 * git checkout, differing only in its `NODE_PATH`.
 *
 * Scenarios:
 *
 * 1. Adding a global folder that holds an `@automovie` package changes the
 *    digest.
 * 2. Rewriting that package's entry file changes the digest again.
 * 3. A repeated read of an unchanged host gives the same digest.
 */
export function test_integration_capture_source_global_folders(): void {
  const script: string = buildSync({
    stdin: {
      contents: [
        `import { digestCaptureSource } from ${JSON.stringify(SOURCE)};`,
        "const root = process.argv[process.argv.length - 1];",
        'digestCaptureSource({ root, module: "subject.ts", props: null, backend: "probe" })',
        "  .then((digest) => process.stdout.write(JSON.stringify(digest)));",
      ].join("\n"),
      resolveDir: path.dirname(SOURCE),
      loader: "ts",
    },
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    target: "node22",
  }).outputFiles[0]!.text;
  const base: string = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-global-")));
  try {
    const root: string = path.join(base, "production");
    fs.mkdirSync(root);
    fs.writeFileSync(path.join(root, "subject.ts"), "export const subject = 1;\n");
    for (const args of [
      ["init", "--quiet"],
      ["add", "subject.ts"],
      ["-c", "user.name=probe", "-c", "user.email=probe@example.invalid", "commit", "--quiet", "-m", "subject"],
    ])
      execFileSync("git", ["-C", root, ...args], { stdio: "ignore" });
    const global: string = path.join(base, "global");
    const pkg: string = path.join(global, "@automovie", "probe");
    fs.mkdirSync(pkg, { recursive: true });
    fs.writeFileSync(
      path.join(pkg, "package.json"),
      JSON.stringify({ name: "@automovie/probe", version: "1.0.0", main: "index.js" }),
    );
    fs.writeFileSync(path.join(pkg, "index.js"), "exports.value = 1;\n");
    function digest(searched: string | null): string {
      // The child runs a bundled script, so it leaves out the runner's
      // TypeScript preloads and their settings.
      const env: NodeJS.ProcessEnv = Object.fromEntries(
        Object.entries(process.env).filter(
          ([name]: [string, string | undefined]): boolean =>
            name !== "NODE_OPTIONS" && name !== "NODE_PATH" && !name.startsWith("TTSX_"),
        ),
      );
      if (searched !== null) env.NODE_PATH = searched;
      const child: SpawnSyncReturns<string> = spawnSync(process.execPath, ["-", root], {
        input: script,
        env,
        encoding: "utf8",
      });
      assert.equal(child.status, 0, child.stderr);
      const value: string | null = JSON.parse(child.stdout);
      assert.equal(typeof value, "string", "the checkout is a git work tree");
      return value!;
    }
    const without: string = digest(null);
    const listed: string = digest(global);
    assert.notEqual(listed, without, "a global folder's SDK package enters the digest");
    assert.equal(digest(global), listed, "an unchanged host repeats its digest");
    fs.writeFileSync(path.join(pkg, "index.js"), "exports.value = 2;\n");
    assert.notEqual(digest(global), listed, "a rewritten global entry file changes the digest");
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
}

const SOURCE: string = path.resolve(
  __dirname,
  "../../../../packages/cli/src/internal/capture/digestCaptureSource.ts",
);
