import type {} from "node:module";

const assert: typeof import("node:assert/strict") = require(
  "node:assert/strict",
);
const { execFileSync }: typeof import("node:child_process") = require(
  "node:child_process",
);
const fs: typeof import("node:fs") = require("node:fs");
const { Module, createRequire }: typeof import("node:module") = require(
  "node:module",
);
const path: typeof import("node:path") = require("node:path");

interface ICompilableModule extends NodeJS.Module {
  _compile(code: string, filename: string): void;
}

interface IEsbuild {
  transformSync(
    content: string,
    options: { format: "cjs"; loader: "ts" | "tsx"; sourcefile: string; target: string },
  ): { code: string };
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

/** Test folders of the benchmark's checkout that an older one reads as its own. */
const SHARED: readonly string[] = [
  "test/src/benchmarks/motion",
];

/**
 * Read the modules of a checkout from its sources, compiled in memory.
 *
 * Both versions run the benchmark of `benchmarkRoot`. Its files keep the path
 * they would have in `root`, so everything they import is that version's own.
 * A package is read by its name, and a file by a path from the benchmark's
 * folder.
 *
 * With a `tree`, only the TypeScript sources of the packages come from it. The benchmark, the
 * manifests and the installed modules are those on disk.
 */
function loadSources(
  { root, benchmarkRoot, target, tree, overlay = [] }: ISources,
): (
  specifier: string,
) => unknown {
  assert(tree !== undefined || overlay.length === 0, "Sources lie over those of a tree only");
  const stored: Map<string, Buffer> | undefined = tree === undefined
    ? undefined
    : readTree(root, tree);
  for (const file of overlay) {
    const place: string = path.join(root, file);
    // A file that is gone from disk is gone from this version as well.
    if (fs.existsSync(place)) stored!.set(file, fs.readFileSync(place));
    else assert(stored!.delete(file), `Neither the disk nor ${tree} holds ${file}`);
  }
  const fromRunner: NodeJS.Require = createRequire(
    path.join(benchmarkRoot, "test/package.json"),
  );
  const fromRoot: NodeJS.Require = createRequire(
    path.join(root, "package.json"),
  );
  const { transformSync }: IEsbuild = fromRunner("esbuild");
  const shared: readonly string[] = SHARED.map((folder: string): string =>
    path.join(benchmarkRoot, folder),
  );
  const compile = (content: string, file: string): string => transformSync(
    content,
    {
      format: "cjs",
      loader: file.endsWith(".tsx") ? "tsx" : "ts",
      sourcefile: file,
      target,
    },
  ).code;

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

  /** The source of the tree that a relative import of one of its files names. */
  function storedFile(request: string, parent: string | undefined): string | undefined {
    if (stored === undefined || !request.startsWith(".") || parent === undefined || !stored.has(pathIn(root, parent)))
      return undefined;
    const wanted: string = path.resolve(path.dirname(parent), request);
    return ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
      .map((ending: string): string => path.normalize(wanted + ending))
      .find((file: string): boolean => stored.has(pathIn(root, file)));
  }

  if (root !== benchmarkRoot || stored !== undefined) {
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
      const known: string | undefined = storedFile(request, parent?.filename);
      if (known !== undefined) return known;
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
      if (stored !== undefined && isWithin(path.join(root, "packages"), file)) {
        const content: Buffer | undefined = stored.get(pathIn(root, file));
        assert(content, `${tree} holds no ${pathIn(root, file)}`);
        (module as ICompilableModule)._compile(compile(content.toString("utf8"), file), file);
        return;
      }
      const source: string = fs.existsSync(file) ? file : (sharedFile(file) ?? file);
      (module as ICompilableModule)._compile(compile(fs.readFileSync(source, "utf8"), file), file);
    };
  }

  return (specifier: string): unknown => {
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
  };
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

/** Read the TypeScript sources of the packages at a commit or tree, by their path from the root. */
function readTree(root: string, tree: string): Map<string, Buffer> {
  const git = (args: readonly string[], input: string): Buffer => execFileSync("git", args, {
    cwd: root,
    input,
    maxBuffer: 1024 ** 3,
    stdio: ["pipe", "pipe", "inherit"],
    windowsHide: true,
  });
  const files: readonly (readonly [object: string, file: string])[] = git(
    ["ls-tree", "-r", "-z", "--full-tree", "--format=%(objectname) %(path)", tree, "packages"],
    "",
  ).toString("utf8").split("\0")
    .filter((line: string): boolean => /(?<!\.test)\.tsx?$/u.test(line))
    .map((line: string): readonly [string, string] => [
      line.slice(0, line.indexOf(" ")),
      line.slice(line.indexOf(" ") + 1),
    ]);
  const output: Buffer = git(
    ["cat-file", "--buffer", "--batch=%(objectsize)"],
    files.map(([object]): string => `${object}\n`).join(""),
  );
  // Each source follows a line with its size and ends with a line break of its own.
  let at: number = 0;
  return new Map(files.map(([, file]): [string, Buffer] => {
    const begin: number = output.indexOf("\n", at) + 1;
    const end: number = begin + Number(output.toString("latin1", at, begin - 1));
    at = end + 1;
    return [file, output.subarray(begin, end)];
  }));
}

/** The path that Git gives a file of a checkout. */
function pathIn(root: string, file: string): string {
  return path.relative(root, file).replaceAll("\\", "/");
}

function isWithin(folder: string, file: string): boolean {
  const relative: string = path.relative(folder, file);
  return !relative.startsWith(`..${path.sep}`) &&
    relative !== ".." &&
    !path.isAbsolute(relative);
}

module.exports = { loadSources };
