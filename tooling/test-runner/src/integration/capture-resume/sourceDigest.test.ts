import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { digestCaptureSource } from "../../../../../packages/cli/src/internal/capture/digestCaptureSource";

/*
 * `automovie capture --resume` proves the drawn source with git and the
 * installed `@automovie/*` entry files, so only a real git checkout and real
 * installed packages show it. The production installs an SDK whose own
 * dependency is nested beneath it, and git ignores `node_modules`.
 */
void describe("digestCaptureSource", () => {
  async function write(file: string, contents: string): Promise<void> {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, contents);
  }

  void test("proves nothing outside git and follows each rebuilt installed entry inside it", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-capture-resume-"),
    );
    try {
      const sdk: string = path.join(root, "node_modules", "@automovie", "sdk");
      const core: string = path.join(sdk, "node_modules", "@automovie", "core");
      await write(
        path.join(sdk, "package.json"),
        JSON.stringify({
          name: "@automovie/sdk",
          version: "1.0.0",
          exports: { ".": { import: "./lib/index.mjs" } },
          dependencies: { "@automovie/core": "1.0.0" },
        }),
      );
      await write(path.join(sdk, "lib", "index.mjs"), "export {};\n");
      await write(
        path.join(core, "package.json"),
        JSON.stringify({ name: "@automovie/core", version: "1.0.0", main: "lib/index.js" }),
      );
      await write(path.join(core, "lib", "index.js"), "1;\n");
      const digest = (): Promise<string | null> =>
        digestCaptureSource({
          root,
          module: "src/subjects.ts",
          props: null,
          backend: "swiftshader",
        });

      assert.equal(await digest(), null);

      await write(path.join(root, ".gitignore"), "node_modules/\n");
      await write(path.join(root, "package.json"), "{}\n");
      for (const args of [
        ["init", "-q"],
        ["add", "."],
        ["-c", "user.name=test", "-c", "user.email=test@example.com", "commit", "-q", "-m", "production"],
      ])
        execFileSync("git", ["-C", root, ...args], { stdio: "ignore" });
      const committed: string | null = await digest();
      assert.ok(committed !== null);
      assert.equal(await digest(), committed);

      await write(path.join(sdk, "lib", "index.mjs"), "export {};//\n");
      const rebuilt: string | null = await digest();
      await write(path.join(core, "lib", "index.js"), "2;\n");
      const nested: string | null = await digest();
      await write(path.join(root, "src", "subjects.ts"), "export {};\n");
      const untracked: string | null = await digest();
      assert.equal(
        new Set([committed, rebuilt, nested, untracked]).size,
        4,
      );
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
