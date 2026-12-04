import { TestValidator } from "@nestia/e2e";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

import { digestCaptureSource } from "../../../../packages/cli/src/internal/capture/digestCaptureSource";
import { repositoryRoot } from "../internal/repositoryRoot";

/**
 * A drawn capture's source identity includes the installed SDK and its dependencies.
 *
 * Each rebuilt package entry changes the digest, even when Git ignores its
 * installation. Outside a checkout there is no digest. The production skill
 * documents the resume command.
 */
export async function test_cli_capture_resume_option(): Promise<void> {
  const root: string = await fs.mkdtemp(
    path.join(os.tmpdir(), "automovie-capture-resume-"),
  );
  try {
    const sdk: string = path.join(root, "node_modules", "@automovie", "sdk");
    const dependency: string = path.join(
      sdk,
      "node_modules",
      "@automovie",
      "core",
    );
    await fs.mkdir(path.join(sdk, "lib"), { recursive: true });
    await fs.mkdir(path.join(dependency, "lib"), { recursive: true });
    await fs.writeFile(
      path.join(sdk, "package.json"),
      JSON.stringify({
        name: "@automovie/sdk",
        version: "1.0.0",
        exports: { ".": { import: "./lib/index.mjs" } },
        dependencies: { "@automovie/core": "1.0.0" },
      }),
    );
    await fs.writeFile(path.join(sdk, "lib", "index.mjs"), "export {};\n");
    await fs.writeFile(
      path.join(dependency, "package.json"),
      JSON.stringify({
        name: "@automovie/core",
        version: "1.0.0",
        main: "lib/index.js",
      }),
    );
    await fs.writeFile(path.join(dependency, "lib", "index.js"), "1;\n");
    async function digest(): Promise<string | null> {
      return digestCaptureSource({
        root,
        module: "src/subjects.ts",
        props: null,
        backend: "swiftshader",
      });
    }
    TestValidator.equals("outside git there is no proof", await digest(), null);
    await fs.writeFile(path.join(root, ".gitignore"), "node_modules/\n");
    await fs.writeFile(path.join(root, "package.json"), "{}\n");
    for (const args of [
      ["init", "-q"],
      ["add", "."],
      [
        "-c",
        "user.name=test",
        "-c",
        "user.email=test@example.com",
        "commit",
        "-q",
        "-m",
        "production",
      ],
    ])
      execFileSync("git", ["-C", root, ...args], { stdio: "ignore" });
    const first: string | null = await digest();
    await fs.writeFile(path.join(sdk, "lib", "index.mjs"), "export {};//\n");
    const rebuilt: string | null = await digest();
    await fs.writeFile(path.join(dependency, "lib", "index.js"), "2;\n");
    const nested: string | null = await digest();
    TestValidator.predicate(
      "each rebuilt entry file changes the digest",
      first !== null &&
        rebuilt !== null &&
        nested !== null &&
        new Set([first, rebuilt, nested]).size === 3,
    );
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }

  TestValidator.predicate(
    "the sustained-runs rule names automovie capture --resume",
    (
      await fs.readFile(
        path.join(
          repositoryRoot(),
          "packages/template/scaffold/instructions/.agents/skills/production/sustained-runs.md",
        ),
        "utf8",
      )
    ).includes("`automovie capture --resume`"),
  );
}
