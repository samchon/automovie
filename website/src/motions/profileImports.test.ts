import { type BuildResult, build } from "esbuild";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "vitest";

// The profile workflow installs the site and the packages its dependencies
// reach. A package that a source imports but its manifest lists only for
// development stays linked there without its own dependencies.
test("the profile reaches workspace packages only through declared dependencies", async (): Promise<void> => {
  const { metafile }: BuildResult<{ metafile: true }> = await build({
    entryPoints: [resolve("build/profileCases.ts")],
    bundle: true,
    write: false,
    metafile: true,
    platform: "node",
    logLevel: "silent",
    define: { PROFILE_WORK: "undefined" },
  });
  const undeclared: Set<string> = new Set();
  const manifests: Map<string, IManifest> = new Map();
  let workspace: number = 0;
  /** The manifest of the package that owns a folder. */
  function readManifest(folder: string): IManifest {
    let manifest: IManifest | undefined = manifests.get(folder);
    if (manifest === undefined) {
      const file: string = join(folder, "package.json");
      manifest = existsSync(file)
        ? (JSON.parse(readFileSync(file, "utf8")) as IManifest)
        : readManifest(dirname(folder));
      manifests.set(folder, manifest);
    }
    return manifest;
  }
  for (const [file, { imports }] of Object.entries(metafile.inputs)) {
    if (file.includes("node_modules/")) continue;
    const { name: owner, dependencies }: IManifest = readManifest(dirname(resolve(file)));
    for (const { original } of imports) {
      const name: string | undefined = /^@automovie\/[^/]+/u.exec(original ?? "")?.[0];
      if (name === undefined) continue;
      ++workspace;
      if (name !== owner && dependencies?.[name] === undefined)
        undeclared.add(`${file} imports ${name}`);
    }
  }
  assert.ok(workspace > 0, "the bundle reaches the workspace packages");
  assert.deepEqual([...undeclared], []);
});

interface IManifest {
  name: string;
  dependencies?: Record<string, string>;
}
