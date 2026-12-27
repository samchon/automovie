import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { packedEntryErrors } from "@automovie/config/packed-entry-errors";
import { sdkArchiveErrors } from "@automovie/config/sdk-archive";

type IPackageManifest = Parameters<typeof sdkArchiveErrors>[0] & { private?: boolean };

/*
 * Verify that a freshly scaffolded production installs and builds against the
 * checkout's packed packages. The checkout's TypeScript CLI writes the
 * scaffold, and installation, build and lint run in a temporary directory
 * outside the workspace.
 */
function main(): void {
  const workspace: string = process.cwd();
  const temporary: string = fs.mkdtempSync(
    path.join(fs.realpathSync(os.tmpdir()), "automovie-e2e-"),
  );
  try {
    const archives: Map<string, string> = pack(
      path.join(workspace, "packages"),
      path.join(temporary, "tarballs"),
    );
    const overrides: string = workspaceOverrides(archives);
    checkStandaloneLauncher(path.join(temporary, "launcher"), archives);
    const production: string = path.join(temporary, "production");
    pnpm(workspace, ["run", "automovie", "create", production]);

    // Keep the generated catalogs and bind only their package resolution.
    fs.appendFileSync(path.join(production, "pnpm-workspace.yaml"), overrides);
    pnpm(production, ["install", "--no-frozen-lockfile"]);
    pnpm(production, ["run", "build"]);
    pnpm(production, ["run", "lint"]);
  } finally {
    fs.rmSync(temporary, { recursive: true });
  }
}

/** Check the launcher tarball outside every SDK dependency tree. */
function checkStandaloneLauncher(
  directory: string,
  archives: ReadonlyMap<string, string>,
): void {
  const launcher: string | undefined = archives.get("automovie");
  assert.ok(launcher);
  fs.mkdirSync(directory);
  fs.writeFileSync(
    path.join(directory, "package.json"),
    JSON.stringify({ private: true, dependencies: { automovie: launcher } }),
  );
  pnpm(directory, ["install", "--ignore-scripts", "--no-frozen-lockfile"]);
  // Isolate module lookup from the checkout's pnpm shim and global packages.
  const result: ReturnType<typeof spawnSync> = spawnSync(
    process.execPath,
    [
      "--no-global-search-paths",
      "--input-type=module",
      "--eval",
      `import assert from "node:assert/strict";
       import { spawnSync } from "node:child_process";
       import { createRequire } from "node:module";
       import { dirname, join } from "node:path";
       import { AutoMovieCliCommand } from "automovie";
       const load = createRequire(import.meta.resolve("automovie"));
       for (const name of [
         "@automovie/host", "@automovie/compiler", "@automovie/interface", "@automovie/exchange",
         "@automovie/geometry", "@automovie/physics", "@automovie/kinematics", "@automovie/film",
       ])
         assert.throws(() => load.resolve(name), { code: "MODULE_NOT_FOUND" });
       const manifest = load.resolve("automovie/package.json");
       const entry = join(dirname(manifest), load(manifest).bin.automovie);
       const missing = spawnSync(process.execPath, ["--no-global-search-paths", entry, "build"], {
         encoding: "utf8",
       });
       if (missing.error) throw missing.error;
       assert.equal(missing.status, 1, missing.stderr);
       assert.ok(missing.stderr.includes("no @automovie/host is installed in " + process.cwd()));
       assert.ok(missing.stderr.includes("pnpm install"));
       assert.deepEqual(AutoMovieCliCommand.readArguments(["--help"]), { command: "help" });
       assert.equal(await AutoMovieCliCommand.run(["node", "automovie", "create", "studio", "--workspace"]), 0);
       process.chdir("studio");
       assert.equal(await AutoMovieCliCommand.run(["node", "automovie", "add", "movies/film"]), 0);`,
    ],
    { cwd: directory, stdio: "inherit" },
  );
  if (result.error) throw result.error;
  assert.equal(result.status, 0);
  const production: { devDependencies: Record<string, string> } = JSON.parse(
    fs.readFileSync(
      path.join(directory, "studio", "movies", "film", "package.json"),
      "utf8",
    ),
  );
  assert.equal(production.devDependencies["@automovie/host"], "catalog:automovie");
}

/* Use each public package's normal publish configuration. */
function pack(packages: string, destination: string): Map<string, string> {
  const archives: Map<string, string> = new Map();
  const errors: string[] = [];
  fs.mkdirSync(destination);
  for (const entry of fs.readdirSync(packages, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const directory: string = path.join(packages, entry.name);
    const manifestFile: string = path.join(directory, "package.json");
    if (!fs.existsSync(manifestFile)) continue;
    const manifest: IPackageManifest = JSON.parse(
      fs.readFileSync(manifestFile, "utf8"),
    ) as IPackageManifest;
    if (manifest.private === true) continue;
    const filename: string = `${manifest.name.replace(/^@/u, "").replace("/", "-")}.tgz`;
    const archive: string = path.join(destination, filename);
    pnpm(directory, ["pack", "--silent", "--out", archive]);
    const entries: string[] = tar(["-tzf", archive]).trimEnd().split(/\r?\n/u)
      .map((file: string): string => file.replace(/^package\//u, ""));
    const packed: Parameters<typeof packedEntryErrors>[1] = JSON.parse(
      tar(["-xOzf", archive, "package/package.json"]),
    );
    const disk: string[] = ["src", "lib"].flatMap((root: string): string[] =>
      fs.readdirSync(path.join(directory, root), { recursive: true, withFileTypes: true })
        .filter((file) => file.isFile())
        .map((file) => path.relative(directory, path.join(file.parentPath, file.name)).split(path.sep).join("/")),
    );
    for (const error of [
      ...packedEntryErrors(manifest, packed),
      ...sdkArchiveErrors(manifest, disk, entries),
    ])
      errors.push(`${manifest.name}: ${error}`);
    if (manifest.name === "@automovie/human" || manifest.name === "@automovie/interface") {
      // Remove a transitive module from an in-memory copy of this exact
      // archive listing. Never alter the tarball installed by the smoke test.
      const child = manifest.name === "@automovie/human" ? "generation/anatomy" : "human/parameters";
      for (const file of [`src/${child}/index.ts`, `lib/${child}/index.d.ts`, `lib/${child}/index.js`]) {
        const missing = entries.filter((entry) => entry !== file);
        assert.deepEqual(sdkArchiveErrors(manifest, disk, missing), [`Missing packed file ${file}`]);
      }
    }
    archives.set(manifest.name, `file:${archive.split(path.sep).join("/")}`);
  }
  assert.deepEqual(errors, []);
  return archives;
}

/** Read the member names or one manifest without unpacking files to disk. */
function tar(args: string[]): string {
  const result = spawnSync("tar", args, {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

/* Force transitive AutoMovie dependencies to use this checkout's tarballs too. */
function workspaceOverrides(archives: ReadonlyMap<string, string>): string {
  const entries: string[] = Array.from(
    archives,
    ([name, archive]: [string, string]): string =>
      `  ${JSON.stringify(name)}: ${JSON.stringify(archive)}`,
  );
  return ["", "overrides:", ...entries, ""].join("\n");
}

/* Let PowerShell resolve the Windows pnpm shim and preserve each argument. */
function pnpm(cwd: string, args: string[]): void {
  const result: ReturnType<typeof spawnSync> =
    process.platform === "win32"
      ? spawnSync(
          "powershell.exe",
          [
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            powershellCommand(args),
          ],
          { cwd, stdio: "inherit" },
        )
      : spawnSync("pnpm", args, { cwd, stdio: "inherit" });
  if (result.error !== undefined) throw result.error;
  if (result.status !== 0)
    throw new Error(`pnpm ${args.join(" ")} failed in ${cwd}.`);
}

function powershellCommand(args: readonly string[]): string {
  const quoted: string[] = args.map(
    (arg: string): string => `'${arg.replaceAll("'", "''")}'`,
  );
  return `& pnpm ${quoted.join(" ")}; exit $LASTEXITCODE`;
}

main();
