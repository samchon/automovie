import type {} from "node:module";

const assert: typeof import("node:assert/strict") = require(
  "node:assert/strict",
);
const { execFile }: typeof import("node:child_process") = require(
  "node:child_process",
);
const { availableParallelism }: typeof import("node:os") = require("node:os");
const fs: typeof import("node:fs") = require("node:fs");
const { Module, SourceMap, createRequire }: typeof import("node:module") = require(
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
  onResolve(options: { filter: RegExp }, resolve: (asked: IAsked) => { path: string }): void;
  onLoad(options: { filter: RegExp }, load: (asked: IAsked) => { contents: string; loader: "ts" | "tsx" }): void;
}

interface IEsbuild {
  transformSync(
    content: string,
    options: { format: "cjs"; loader: "ts" | "tsx"; sourcefile: string; target: string },
  ): { code: string };
  build(options: Readonly<Record<string, unknown>>): Promise<{ outputFiles: { path: string; text: string }[] }>;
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
}

/** The modules of one version, and where the functions of its bundles stand. */
interface ILoaded {
  read(specifier: string): unknown;
  /** The source and the line of a place in a bundle, all counted from zero. Any other place is given back. */
  locate(url: string, line: number, column: number): { url: string; line: number };
}

/** A package compiled into one module, or what stopped that. */
type Bundle = { readonly code: string; readonly map: string } | { readonly error: unknown };

/** The packages that a workload can read. */
const PACKAGES: readonly string[] = [
  "archetypes", "compiler", "geometry", "human", "kinematics", "motions", "physics", "render",
].map((name: string): string => `@automovie/${name}`);

/** Test folders of the benchmark's checkout that an older one reads as its own. */
const SHARED: readonly string[] = [
  "test/src/benchmarks/motion",
];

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
  { root, benchmarkRoot, target, tree, overlay = [] }: ISources,
): Promise<ILoaded> {
  assert(tree !== undefined || overlay.length === 0, "Sources lie over those of a tree only");
  const stored: Map<string, string> | undefined = tree === undefined
    ? undefined
    : await readTree(root, tree);
  for (const file of overlay) {
    const place: string = path.join(root, file);
    // A file that is gone from disk is gone from this version as well.
    if (fs.existsSync(place)) stored!.set(place, fs.readFileSync(place, "utf8"));
    else assert(stored!.delete(place), `Neither the disk nor ${tree} holds ${file}`);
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
    reachedEntries(root).map(async (entry: string): Promise<[string, Bundle]> => [entry, await bundle(entry)]),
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
        plugins: stored === undefined ? [] : [{ name: "automovie:stored-sources", setup: serveStored }],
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
    asked.onResolve({ filter: /^\./ }, ({ path: request, importer }): { path: string } => {
      const file: string | undefined = storedFile(request, importer);
      assert(file, `${tree} holds no ${request} for ${importer}`);
      return { path: file };
    });
    asked.onLoad({ filter: /\.tsx?$/ }, ({ path: file }) => {
      const contents: string | undefined = stored!.get(file);
      assert(contents !== undefined, `${tree} holds no ${file}`);
      return { contents, loader: loaderOf(file) };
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
        (module as ICompilableModule)._compile(built.code, file);
        return;
      }
      const source: string = fs.existsSync(file) ? file : (sharedFile(file) ?? file);
      (module as ICompilableModule)._compile(compile(fs.readFileSync(source, "utf8"), file), file);
    };
  }

  const maps: Map<string, InstanceType<typeof SourceMap>> = new Map();
  return {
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
    locate(url: string, line: number, column: number): { url: string; line: number } {
      const built: Bundle | undefined = bundles.get(url);
      if (built === undefined || "error" in built) return { url, line };
      const map: InstanceType<typeof SourceMap> = maps.get(url) ?? new SourceMap(JSON.parse(built.map));
      maps.set(url, map);
      const entry = map.findEntry(line, column);
      return "originalSource" in entry
        ? { url: path.resolve(path.dirname(url), entry.originalSource), line: entry.originalLine }
        : { url, line };
    },
  };
}

function loaderOf(file: string): "ts" | "tsx" {
  return file.endsWith(".tsx") ? "tsx" : "ts";
}

/** The entries of the packages that a workload can read and of those that they need when they run. */
function reachedEntries(root: string): readonly string[] {
  const reached: Set<string> = new Set(PACKAGES);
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
    for (const needed of Object.keys(dependencies)) if (needed.startsWith("@automovie/")) reached.add(needed);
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
async function readTree(root: string, tree: string): Promise<Map<string, string>> {
  const git = (args: readonly string[], input: string): Promise<Buffer> => new Promise((resolve, reject): void => {
    const child = execFile(
      "git",
      args,
      { cwd: root, encoding: "buffer", maxBuffer: 1024 ** 3, windowsHide: true },
      (error, output): void => (error === null ? resolve(output) : reject(error)),
    );
    child.stdin!.end(input);
  });
  const listed: Buffer = await git(
    ["ls-tree", "-r", "-z", "--full-tree", "--format=%(objectname) %(path)", tree, "packages"],
    "",
  );
  const files: readonly (readonly [object: string, file: string])[] = listed.toString("utf8").split("\0")
    .filter((line: string): boolean => /(?<!\.test)\.tsx?$/u.test(line))
    .map((line: string): readonly [string, string] => [
      line.slice(0, line.indexOf(" ")),
      line.slice(line.indexOf(" ") + 1),
    ]);
  const share: number = Math.ceil(files.length / availableParallelism());
  const shares: (typeof files)[] = [];
  for (let from: number = 0; from < files.length; from += share) shares.push(files.slice(from, from + share));
  const read: [string, string][][] = await Promise.all(shares.map(async (part): Promise<[string, string][]> => {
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
