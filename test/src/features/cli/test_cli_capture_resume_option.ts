import { AutoMovieRenderCapture } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieCliCapture } from "automovie";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

import { digestCaptureSource } from "../../../../packages/cli/src/internal/capture/digestCaptureSource";
import { repositoryRoot } from "../internal/repositoryRoot";

/**
 * `automovie capture --resume` is a switch of a drawn capture, its source
 * digest sees a rebuilt SDK, and the production skill names it.
 *
 * Scenarios:
 *
 * 1. `--resume` beside `--module`, before another option, reads as on and leaves
 *    the request without it; absent, it reads as off.
 * 2. `--resume` with a value, with `--file`, with `--retained` and with
 *    `--review-rate` is refused.
 * 3. In a git checkout whose `node_modules` git ignores, rewriting the entry file
 *    of an installed `@automovie/*` package, or of the `@automovie/*` package
 *    it depends on, changes the source digest; outside a checkout the digest is
 *    null.
 * 4. The production skill's sustained-runs rule names `automovie capture
 *    --resume`.
 */
export async function test_cli_capture_resume_option(): Promise<void> {
  function read(
    args: string[],
  ): ReturnType<typeof AutoMovieCliCapture.readHostOptions> {
    return AutoMovieCliCapture.readHostOptions(
      AutoMovieRenderCapture.readArguments(args),
    );
  }

  // 1. On beside a drawn subject, off when absent.
  const resumed: ReturnType<typeof read> = read([
    "--module",
    "src/subjects.ts",
    "--resume",
    "--subject",
    "duel",
  ]);
  TestValidator.equals(
    "the switch is on and taken from the request",
    [resumed.resume, [...resumed.request.keys()]],
    [true, ["subject"]],
  );
  TestValidator.equals(
    "absent, it is off",
    read(["--module", "src/subjects.ts"]).resume,
    false,
  );

  // 2. Refusals.
  for (const args of [
    ["--module", "src/subjects.ts", "--resume=yes"],
    ["--file", "film.mp4", "--resume"],
    [
      "--retained",
      "r.json",
      "--record-sha256",
      "a".repeat(64),
      "--frames",
      "0:1",
      "--subject",
      "s",
      "--projection-key",
      "k",
      "--resume",
    ],
    ["--review-rate", "30", "--review-frames", "0:9", "--resume"],
  ])
    TestValidator.error(args.join(" "), (): void => {
      read(args);
    });

  // 3. The installed SDK is part of the source.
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

  // 4. The production skill names the command.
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
