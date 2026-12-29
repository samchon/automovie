import type {} from "node:module";

const assert: typeof import("node:assert/strict") = require(
  "node:assert/strict",
);
const { execFile }: typeof import("node:child_process") = require(
  "node:child_process",
);
const { availableParallelism }: typeof import("node:os") = require("node:os");
const fs: typeof import("node:fs") = require("node:fs");
const { Module, createRequire }: typeof import("node:module") = require(
  "node:module",
);
const path: typeof import("node:path") = require("node:path");

interface ICompilableModule extends NodeJS.Module {
  _compile(code: string, filename: string): void;
}

/** One question of esbuild to a plugin. */
interface IAsked {
  readonly path: string;
  readonly importer: string;
}

interface IBuild {
  onResolve(
    options: { filter: RegExp },
    resolve: (asked: IAsked) => { path: string },
  ): void;
  onLoad(
    options: { filter: RegExp },
    load: (asked: IAsked) => { contents: string; loader: "ts" | "tsx"; resolveDir?: string },
  ): void;
}

interface IEsbuild {
  transformSync(
    content: string,
    options: { format: "cjs"; loader: "ts" | "tsx"; sourcefile: string; target: string },
  ): { code: string };
  build(
    options: Readonly<Record<string, unknown>>,
  ): Promise<{ outputFiles: { path: string; text: string }[] }>;
}

/** The checkouts and the compile target of one run. */
interface ISources {
  /** The checkout whose packages are measured. */
  readonly root: string;
  /** The checkout whose benchmark runs. */
  readonly benchmarkRoot: string;
  /** What esbuild compiles the sources for. */
  readonly target: string;
  /** Commit or tree of `root` whose package sources are read. Absent, the files on disk are. */
  readonly tree?: string;
  /** Sources taken from disk over those of `tree`, by their path from `root`. */
  readonly overlay?: readonly string[];
  readonly sessions?: boolean;
  readonly plan?: boolean;
  readonly loose?: boolean;
  /** Only counted runs insert probes in the source, before bundling. */
  readonly instrument?: (file: string, contents: string) => string;
  readonly instrumentBundle?: (file: string, code: string, target: object) => string;
}

/** The modules of one version, and where the functions of its bundles stand. */
interface ILoaded {
  readonly sourceMaps: () => [string, { map: string }][];
  read(specifier: string): unknown;
  /** The source and the line of a place in a bundle, all counted from zero. Any other place is given back. */
  locate(
    url: string,
    line: number,
    column: number,
  ): { url: string; line: number };
}

/** A package compiled into one module, or what stopped that. */
type Bundle = { readonly code: string; readonly map: string } | { readonly error: unknown };

/** The packages that a workload can read. */
const PACKAGES: readonly string[] = [
  "archetypes", "compiler", "geometry", "human", "kinematics", "motions", "physics", "render",
].map((name: string): string => `@automovie/${name}`);

/** Test folders of the benchmark's checkout that an older one reads as its own. */
const SHARED: readonly string[] = ["test/src/benchmarks/motion"];

/**
 * Read the modules of a checkout from its sources, compiled in memory.
 *
 * Every package is one bundle, and all are built at the same time. One that does not compile
 * stops only the workload that reads it. Both versions run the benchmark of `benchmarkRoot`.
 * Its files keep the path they would have in `root`, so everything they import is that
 * version's own. A package is read by its name, and a file by a path from the benchmark's folder.
 *
 * With a `tree`, only the TypeScript sources of the packages come from it. The benchmark, the
 * manifests and the installed modules are those on disk.
 */
async function loadSources(
  { root, benchmarkRoot, target, tree, overlay = [], sessions = false, plan = false, loose = false, instrument, instrumentBundle }: ISources,
): Promise<ILoaded> {
  assert(
    tree !== undefined || overlay.length === 0,
    "Sources lie over those of a tree only",
  );
  assert(
    [sessions, plan, loose].filter(Boolean).length <= 1,
    "Load only the requested fixtures",
  );
  const trials = sessions || plan || loose;
  assert(
    !trials || root === benchmarkRoot,
    "Internal fixtures require a tree or the benchmark checkout",
  );
  const entries = reachedEntries(
    root,
    trials ? PACKAGES.filter((name) => name !== "@automovie/render") : PACKAGES,
  );
  const stored: Map<string, string> | undefined = tree === undefined
    ? undefined
    : await readTree(root, tree, entries);
  if (overlay.length) {
    const { applyOverlays } = await import("./internal/applyOverlays.ts");
    await applyOverlays(
      stored!,
      root,
      overlay,
      (source, names) => readTree(root, source, [], names),
      fromDisk,
    );
  }
  async function fromDisk(file: string): Promise<void> {
    const place: string = path.join(root, file);
    if (file.endsWith("/")) {
      assert(
        isWithin(path.join(root, "packages"), place),
        "A source overlay must be in packages",
      );
      const { overlayFolder } = await import("./internal/overlayFolder.ts");
      overlayFolder(
        stored!,
        place,
        fs.readdirSync(place, { recursive: true, encoding: "utf8" }),
        (source) => fs.readFileSync(source, "utf8"),
      );
      return;
    }
    // A file that is gone from disk is gone from this version as well.
    if (fs.existsSync(place))
      stored!.set(place, fs.readFileSync(place, "utf8"));
    else assert(stored!.delete(place), `Neither the disk nor ${tree} holds ${file}`);
  }
  if (stored && loose) {
    const fixture = "packages/physics/src/internal/test/looseTrials.ts";
    stored.set(
      path.join(root, fixture),
      fs.readFileSync(path.join(benchmarkRoot, fixture), "utf8"),
    );
  } else if (stored && trials)
    for (const member of plan ? ["kinematics"] : ["compiler", "kinematics"]) {
      const folder = path.join("packages", member, "src/internal/test");
      for (
        const file of
        fs.readdirSync(path.join(benchmarkRoot, folder), {
          recursive: true,
          encoding: "utf8",
        })
      ) {
        if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue;
        stored.set(
          path.join(root, folder, file),
          fs.readFileSync(path.join(benchmarkRoot, folder, file), "utf8"),
        );
      }
    }
  const fromRunner: NodeJS.Require = createRequire(
    path.join(benchmarkRoot, "test/package.json"),
  );
  const fromRoot: NodeJS.Require = createRequire(
    path.join(root, "package.json"),
  );
  const { build, transformSync }: IEsbuild = fromRunner("esbuild");
  const shared: readonly string[] = SHARED.map((folder: string): string =>
    path.join(benchmarkRoot, folder),
  );
  const compile = (content: string, file: string): string => transformSync(
    content,
    {
      format: "cjs",
      loader: loaderOf(file),
      sourcefile: file,
      target,
    },
  ).code;
  const bundles: ReadonlyMap<string, Bundle> = new Map(await Promise.all(
    entries.map(async (entry: string): Promise<[string, Bundle]> => [entry, await bundle(entry)]),
  ));

  /** Compile a package without what it imports from others, which Node then loads once for all. */
  async function bundle(entry: string): Promise<Bundle> {
    try {
      const { outputFiles } = await build({
        absWorkingDir: root,
        entryPoints: [entry],
        outfile: entry.replace(/\.ts$/u, ".cjs"),
        bundle: true,
        packages: "external",
        write: false,
        format: "cjs",
        platform: "node",
        target,
        // The settings of a checkout are no part of what is measured.
        tsconfigRaw: "{}",
        sourcemap: "external",
        sourcesContent: false,
        logLevel: "silent",
        plugins: stored === undefined && !trials && !instrument ? [] : [{ name: "automovie:stored-sources", setup: serveStored }],
      });
      const [map, code] = [".map", ".cjs"].map((ending: string): string =>
        outputFiles.find((output): boolean => output.path.endsWith(ending))!.text);
      return { map: map!, code: code! };
    } catch (error: unknown) {
      return { error };
    }
  }

  /** Give esbuild the sources of the tree, whatever lies on disk. */
  function serveStored(asked: IBuild): void {
    if (stored) asked.onResolve({ filter: /^\./ }, (
      { path: request, importer },
    ): { path: string } => {
      const file: string | undefined = storedFile(request, importer);
      assert(file, `${tree} holds no ${request} for ${importer}`);
      return { path: file };
    });
    asked.onLoad({ filter: /\.tsx?$/ }, ({ path: file }) => {
      let contents = stored ? stored.get(file) : fs.readFileSync(file, "utf8");
      // Keep the benchmark fixtures identical while resolving their services
      // in the bundle that is being measured. No package publishes a test API.
      if (trials) {
        const relative = path.relative(root, file).split(path.sep).join("/");
        if (sessions && relative === "packages/compiler/src/index.ts")
          contents += '\nexport { sessionStage } from "./internal/test/sessionStage";\n';
        if (loose && relative === "packages/physics/src/index.ts")
          contents += '\nexport { looseTrials } from "./internal/test/looseTrials";\n';
        if (!loose && relative === "packages/kinematics/src/index.ts")
          contents += plan
            ? '\nexport { planTrials } from "./internal/test/planTrials";\n'
            : '\nexport { sessionTrials } from "./internal/test/sessionTrials";\n';
      }
      assert(contents !== undefined, `${tree} holds no ${file}`);
      if (instrument) {
        const name = path.relative(root, file).split(path.sep).join("/");
        if (name.startsWith("packages/")) contents = instrument(name, contents);
      }
      // Historical trees can hold directories deleted on HEAD; esbuild rejects
      // bare external imports when onLoad leaves resolveDir on a missing path.
      let resolveDir: string = path.dirname(file);
      while (!fs.existsSync(resolveDir)) {
        const parent: string = path.dirname(resolveDir);
        if (parent === resolveDir) break;
        resolveDir = parent;
      }
      return { contents, loader: loaderOf(file), resolveDir };
    });
  }

  /** The source of the tree that a relative import of one of its files names. */
  function storedFile(request: string, importer: string): string | undefined {
    const wanted: string = path.resolve(path.dirname(importer), request);
    return ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
      .map((ending: string): string => path.normalize(wanted + ending))
      .find((file: string): boolean => stored!.has(file));
  }

  /** The benchmark's own file for a path of the measured checkout that lacks it. */
  function sharedFile(wanted: string): string | undefined {
    if (!isWithin(root, wanted)) return undefined;
    const base: string = path.join(benchmarkRoot, path.relative(root, wanted));
    if (!shared.some((folder: string): boolean => isWithin(folder, base)))
      return undefined;
    return ["", ".ts", ".tsx", ".cts", "/index.ts", "/index.tsx"]
      .map((ending: string): string => base + ending)
      .find((file: string): boolean => fs.existsSync(file) && fs.statSync(file).isFile());
  }

  if (root !== benchmarkRoot) {
    const internals = Module as typeof Module & {
      _resolveFilename(
        request: string,
        parent: NodeJS.Module | undefined,
        isMain: boolean,
        options?: unknown,
      ): string;
    };
    const resolve = internals._resolveFilename;
    internals._resolveFilename = (request, parent, isMain, options): string => {
      try {
        return resolve.call(internals, request, parent, isMain, options);
      } catch (error: unknown) {
        if ((error as NodeJS.ErrnoException).code !== "MODULE_NOT_FOUND")
          throw error;
        const own: string | undefined = packageEntry(root, request);
        if (own !== undefined) return own;
        if (request === "three") return fromRunner.resolve(request);
        const file: string | undefined = request.startsWith(".") && parent?.filename
          ? sharedFile(path.resolve(path.dirname(parent.filename), request))
          : undefined;
        if (file === undefined) throw error;
        return path.join(root, path.relative(benchmarkRoot, file));
      }
    };
  }

  for (const extension of [".ts", ".tsx"]) {
    const native = require.extensions[extension];
    require.extensions[extension] = (
      module: NodeJS.Module,
      file: string,
    ): void => {
      if (
        !isWithin(root, file) ||
        path.relative(root, file).split(path.sep).includes("node_modules")
      ) {
        assert(native, `No installed TypeScript loader for ${file}`);
        native(module, file);
        return;
      }
      if (isWithin(path.join(root, "packages"), file)) {
        const built: Bundle | undefined = bundles.get(file);
        // A file inside a package would be a second copy of what its bundle holds.
        assert(built, `No package entry that a benchmark reads: ${file}`);
        if ("error" in built) throw built.error;
        const code = instrumentBundle ? instrumentBundle(file, built.code, module) : built.code;
        (module as ICompilableModule)._compile(code, file);
        return;
      }
      const source: string = fs.existsSync(file) ? file : (sharedFile(file) ?? file);
      (module as ICompilableModule)._compile(compile(fs.readFileSync(source, "utf8"), file), file);
    };
  }

  const { locateSource } = await import("./internal/locateSource.ts");
  return {
    sourceMaps: () => [...bundles].flatMap(([file, bundle]) =>
      "map" in bundle ? [[file, { map: bundle.map }]] : []),
    read(specifier: string): unknown {
      if (specifier.startsWith(".")) {
        const file: string = path.join(
          root,
          "test/src/benchmarks/motion",
          specifier,
        );
        if (root === benchmarkRoot) return fromRoot(file);
        // An older checkout may hold a benchmark of its own at this path, which must not run.
        const shown: string | undefined = sharedFile(file);
        if (shown === undefined) return fromRoot(file);
        const module = new Module(file) as ICompilableModule;
        module.filename = file;
        module.paths = createRequire(file).resolve.paths("three")!;
        module._compile(compile(fs.readFileSync(shown, "utf8"), file), file);
        return module.exports;
      }
      const entry: string | undefined = packageEntry(root, specifier);
      return entry === undefined ? fromRunner(specifier) : fromRoot(entry);
    },
    locate: locateSource(bundles),
  };
}

function loaderOf(file: string): "ts" | "tsx" {
  return file.endsWith(".tsx") ? "tsx" : "ts";
}

/** The entries of the packages that a workload can read and of those that they need when they run. */
function reachedEntries(
  root: string,
  packages: readonly string[],
): readonly string[] {
  const reached: Set<string> = new Set(packages);
  for (const name of reached) {
    const entry: string | undefined = packageEntry(root, name);
    // An older checkout may lack a package.
    if (entry === undefined) {
      reached.delete(name);
      continue;
    }
    const { dependencies = {} }: { dependencies?: object } = JSON.parse(
      fs.readFileSync(path.join(path.dirname(entry), "../package.json"), "utf8"),
    );
    for (const needed of Object.keys(dependencies))
      if (
      needed.startsWith("@automovie/")
    )
      reached.add(needed);
  }
  return [...reached].map((name: string): string => packageEntry(root, name)!);
}

/** The source entry of a workspace package named by its scope. */
function packageEntry(root: string, specifier: string): string | undefined {
  const name: RegExpExecArray | null = /^@automovie\/([a-z]+)$/u.exec(
    specifier,
  );
  const file: string = path.join(
    root,
    "packages",
    name?.[1] ?? "",
    "src/index.ts",
  );
  return name !== null && fs.existsSync(file) ? file : undefined;
}

/**
 * Read the TypeScript sources of the packages at a commit or tree, by the path where they would lie.
 *
 * Git keeps a new object in a file of its own and opens one after the other, so many processes read at once.
 */
async function readTree(
  root: string,
  tree: string,
  entries: readonly string[],
  selected?: readonly string[],
): Promise<Map<string, string>> {
  const git = (args: readonly string[], input: string): Promise<Buffer> => new Promise(
    (resolve, reject): void => {
      const child = execFile(
        "git",
        args,
        {
          cwd: root,
          encoding: "buffer",
          maxBuffer: 1024 ** 3,
          windowsHide: true,
        },
        (error, output): void => (error === null
          ? resolve(output)
          : reject(error)),
      );
      child.stdin!.end(input);
    },
  );
  const listed: Buffer = await git(
    [
      "ls-tree",
      "-r",
      "-z",
      "--full-tree",
      "--format=%(objectname) %(path)",
      tree,
      "--",
      ...selected ?? entries.map((file) => path.relative(root, path.dirname(file)).split(path.sep).join("/")),
    ],
    "",
  );
  const files: readonly (readonly [object: string, file: string])[] = listed.toString("utf8").split("\0")
    .filter((line: string): boolean => /(?<!\.test)\.tsx?$/u.test(line) ||
      (/\.test\.tsx?$/u.test(line) && selected?.includes(line.slice(line.indexOf(" ") + 1)) === true))
    .map((line: string): readonly [string, string] => [
      line.slice(0, line.indexOf(" ")),
      line.slice(line.indexOf(" ") + 1),
    ]);
  const share: number = Math.ceil(files.length / availableParallelism());
  const shares: (typeof files)[] = [];
  for (let from: number = 0; from < files.length; from += share)
    shares.push(files.slice(from, from + share));
  const read: [string, string][][] = await Promise.all(shares.map(async (
    part,
  ): Promise<[string, string][]> => {
    const output: Buffer = await git(
      ["cat-file", "--buffer", "--batch=%(objectsize)"],
      part.map(([object]): string => `${object}\n`).join(""),
    );
    // Each source follows a line with its size and ends with a line break of its own.
    let at: number = 0;
    return part.map(([, file]): [string, string] => {
      const begin: number = output.indexOf("\n", at) + 1;
      const end: number = begin + Number(output.toString("latin1", at, begin - 1));
      at = end + 1;
      return [path.join(root, file), output.toString("utf8", begin, end)];
    });
  }));
  return new Map(read.flat());
}

function isWithin(folder: string, file: string): boolean {
  const relative: string = path.relative(folder, file);
  return !relative.startsWith(`..${path.sep}`) &&
    relative !== ".." &&
    !path.isAbsolute(relative);
}

module.exports = { loadSources };
