import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import { createRequire, findPackageJSON } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

import { installedConsumerErrors, packedEntryErrors, sdkArchiveErrors } from "@automovie/config";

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
    checkIsolatedDeclarations(temporary, archives);
    const overrides: string = workspaceOverrides(archives);
    checkStandaloneLauncher(path.join(temporary, "launcher"), archives);
    const production: string = path.join(temporary, "production");
    pnpm(workspace, ["run", "automovie", "create", production]);

    // Keep the generated catalogs and bind only their package resolution.
    fs.appendFileSync(path.join(production, "pnpm-workspace.yaml"), overrides);
    pnpm(production, ["install", "--no-frozen-lockfile"]);
    checkInstalledConsumer(workspace, production, archives);
    pnpm(production, ["run", "build"]);
    // Compile migrated vehicle and garment imports from the packed root entry.
    fs.writeFileSync(path.join(production, "src", "archetypeEntries.ts"), `
import { AutoMovieArchetypeCart, AutoMovieArchetypeShirt } from "@automovie/archetypes";

export function outfit(input: AutoMovieArchetypeShirt.IDraft) {
  return [AutoMovieArchetypeCart.part({ kind: "cart" }), AutoMovieArchetypeShirt.draft(undefined, input)];
}
`);
    pnpm(production, ["run", "lint"]);
  } finally {
    fs.rmSync(temporary, { recursive: true });
  }
}

/** Exercise each public root before installing a scaffold that supplies both. */
function checkIsolatedDeclarations(
  temporary: string,
  archives: ReadonlyMap<string, string>,
): void {
  const examples: Record<string, string> = {
    archetypes: `
import { AutoMovieArchetypeCart } from "@automovie/archetypes";

const cart = AutoMovieArchetypeCart.part({ kind: "cart" });
if (cart.type !== "assembly" || !cart.uses[cart.base])
  throw new Error("The cart has no base part");
`,
    environments: `
import { AutoMovieEnvironmentOpening } from "@automovie/environments";

const door = AutoMovieEnvironmentOpening.betweenRooms({
  id: "entry", kind: "passage", from: "hall", to: "studio", width: 1, height: 2,
});
if (door.wall.from !== "hall" || door.wall.to !== "studio" ||
    door.fill.type !== "void" || door.fill.width !== 1 || door.fill.height !== 2)
  throw new Error("The passage does not join the requested rooms");
`,
  };
  const shared: string = "@automovie/interface";
  const contract: string | undefined = archives.get(shared);
  assert.ok(contract, "Missing packed Interface");
  const compiler: string = path.resolve("node_modules/typescript/bin/tsc");
  const failures: Error[] = [];
  for (const [folder, example] of Object.entries(examples)) {
    const name: string = "@automovie/" + folder;
    const directory: string = path.join(temporary, folder);
    try {
      const archive: string | undefined = archives.get(name);
      assert.ok(archive, "Missing archive " + name);
      fs.mkdirSync(directory);
      const manifest: string = path.join(directory, "package.json");
      fs.writeFileSync(manifest, JSON.stringify({ private: true, dependencies: { [name]: archive } }));
      fs.writeFileSync(path.join(directory, "pnpm-workspace.yaml"),
        "autoInstallPeers: false\nhoist: false\nnodeLinker: isolated\n" +
        workspaceOverrides(new Map([[shared, contract]])));
      pnpm(directory, ["install", "--offline", "--ignore-scripts", "--no-frozen-lockfile"]);

      const entry: string = createRequire(manifest).resolve(name);
      const owner: NodeJS.Require = createRequire(entry);
      const packageFile = findPackageJSON(name, manifest);
      assert.ok(packageFile && fs.realpathSync(packageFile).startsWith(directory + path.sep), name);
      assert.deepEqual(Object.keys(owner(packageFile).dependencies ?? {}), [shared]);
      for (const file of [entry, owner.resolve(shared)])
        assert.ok(fs.realpathSync(file).startsWith(directory + path.sep), "External resolution: " + file);
      for (const other of [...archives.keys(), "@automovie/config"])
        if (other !== name && other !== shared)
          assert.throws(() => owner.resolve(other), { code: "MODULE_NOT_FOUND" }, other);

      // Use the checkout's compiler only as a tool. Resolve and check all
      // declaration imports from the isolated installation, including type-only ones.
      fs.writeFileSync(path.join(directory, "example.mts"), example);
      for (const args of [
        [compiler, "--strict", "--skipLibCheck", "false", "--noEmitOnError",
          "--target", "esnext", "--module", "esnext", "--moduleResolution", "bundler", "example.mts"],
        ["example.mjs"],
      ]) {
        const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, ["--no-global-search-paths", ...args], {
          cwd: directory, stdio: "inherit",
        });
        if (result.error) throw result.error;
        assert.equal(result.status, 0, args[0]);
      }
      console.log("Compiled and ran isolated consumer of " + name);
    } catch (cause) {
      failures.push(new Error("Isolated consumer failed for " + name, { cause }));
    }
  }
  if (failures.length) throw new AggregateError(failures, "Packed declaration checks failed");
}

/** Resolve public entries from the production and dependencies from their installed owner. */
function checkInstalledConsumer(
  workspace: string,
  production: string,
  archives: ReadonlyMap<string, string>,
): void {
  const scaffold: string = path.join(workspace, "packages/cli/scaffold/production");
  const read = (folder: string, file: string): string =>
    fs.readFileSync(path.join(folder, file), "utf8");
  const manifest = JSON.parse(read(scaffold, "package.json"));
  const consumer = JSON.parse(read(production, "package.json"));
  const base: string = path.join(production, "package.json");
  const sdkNames = (dependencies: Record<string, string> = {}): string[] =>
    Object.keys(dependencies).filter((name) => name === "automovie" || name.startsWith("@automovie/")).sort();
  const names = sdkNames({ ...manifest.dependencies, ...manifest.devDependencies });
  assert.deepEqual(sdkNames({ ...consumer.dependencies, ...consumer.devDependencies }), names);
  assert.deepEqual(consumer.scripts, manifest.scripts);
  checkPackedHelp(production, base);
  const members: Parameters<typeof installedConsumerErrors>[0][number][] = [];
  const queue = new Map(names.map((name) => [name, base]));
  for (const [name, parent] of queue) {
    assert.ok(archives.has(name), "Missing SDK archive " + name);
    const source = JSON.parse(read(path.join(workspace, "packages",
      name === "automovie" ? "cli" : name.slice("@automovie/".length)), "package.json"));
    assert.deepEqual(source.exports, { ".": "./src/index.ts" }, name + " workspace entry");
    const located = findPackageJSON(name, parent);
    assert.ok(located, name);
    const file: string = fs.realpathSync(located);
    const load = createRequire(parent);
    const folder: string = path.dirname(file);
    const installed = JSON.parse(read(folder, "package.json"));
    assert.deepEqual(Object.keys(installed.exports), ["."], name + " installed root");
    if (name === "@automovie/compiler") {
      assert.deepEqual(installed.exports["."], {
        types: "./lib/index.d.ts", import: "./lib/index.mjs", default: "./lib/index.mjs",
      });
      assert.ok(!fs.existsSync(path.join(folder, "lib/core/index.mjs")));
    }
    const resolved: Record<string, string> = {};
    for (const [key, entry] of Object.entries(installed.exports as IPackageManifest["publishConfig"]["exports"])) {
      if (typeof entry === "string") continue;
      const specifier: string = name + key.slice(1);
      resolved[specifier] = path.relative(folder, load.resolve(specifier)).split(path.sep).join("/");
      if (entry.types && fs.existsSync(path.join(folder, entry.types)))
        resolved[specifier + "#types"] = entry.types.replace(/^\.\//u, "");
    }
    if (installed.bin?.automovie && fs.existsSync(path.join(folder, installed.bin.automovie)))
      resolved["bin"] = installed.bin.automovie;
    const local = createRequire(file);
    const dependencies = sdkNames(installed.dependencies).filter((dependency) =>
      fs.existsSync(local.resolve(dependency)));
    for (const dependency of dependencies)
      if (!queue.has(dependency)) queue.set(dependency, file);
    members.push({ source, installed, resolved, dependencies, expected: sdkNames(source.dependencies) });
  }
  assert.deepEqual(installedConsumerErrors(members, {
    source: read(scaffold, "evidence.config.ts"),
    installed: read(production, "evidence.config.ts"),
    guide: read(production, ".agents/skills/production/SKILL.md"),
    citations: read(production, ".agents/skills/production/citations.md"),
  }), []);
}

/** Exercise the installed launcher and Host without starting any production engine. */
function checkPackedHelp(production: string, base: string): void {
  const cli = findPackageJSON("automovie", base);
  const host = findPackageJSON("@automovie/host", base);
  assert.ok(cli && host);
  const load = createRequire(base);
  const launcher = load(cli);
  const bin = path.resolve(path.dirname(cli), launcher.bin.automovie);
  const hostPackage = load(host);
  const forbidden = [
    "@automovie/compiler", "@automovie/geometry",
    ...[launcher, hostPackage].flatMap((manifest) => {
      const peers = manifest.peerDependenciesMeta;
      assert.ok(peers, manifest.name + " missing peer metadata");
      return Object.keys(peers).filter((name) => peers[name].optional);
    }),
  ];
  const monitor = `
    import { registerHooks } from "node:module";
    const forbidden = ${JSON.stringify(forbidden)};
    const loaded = new Set();
    let hostLoaded = false;
    registerHooks({
      load(url, context, next) {
        if (url.includes("/node_modules/@automovie/host/")) hostLoaded = true;
        for (const name of forbidden)
          if (url.includes("/node_modules/" + name + "/")) loaded.add(name);
        return next(url, context);
      },
    });
    process.on("exit", () => {
      if (!hostLoaded) throw new Error("Help did not load the installed Host");
      if (loaded.size) throw new Error("Help loaded " + [...loaded].join(", "));
    });
  `;
  const help = execFileSync(process.execPath, [
    "--no-global-search-paths", "--import", "data:text/javascript," + encodeURIComponent(monitor),
    bin, "--help",
  ], { cwd: production, encoding: "utf8" });
  assert.match(help, /^Launcher commands:/mu);
  assert.match(help, /^Production commands:/mu);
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
       import { createRequire, findPackageJSON } from "node:module";
       import { dirname, join } from "node:path";
       import { AutoMovieCliCommand } from "automovie";
       const load = createRequire(import.meta.resolve("automovie"));
       for (const name of [
         "@automovie/host", "@automovie/compiler", "@automovie/interface", "@automovie/exchange",
         "@automovie/geometry", "@automovie/physics", "@automovie/kinematics", "@automovie/film",
       ])
         assert.throws(() => load.resolve(name), { code: "MODULE_NOT_FOUND" });
       const manifest = findPackageJSON("automovie", import.meta.url);
       assert.ok(manifest);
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
