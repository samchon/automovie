import type {} from "node:module";

const assert: typeof import("node:assert/strict") = require(
  "node:assert/strict",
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
}

/** Test folders of the benchmark's checkout that an older one reads as its own. */
const SHARED: readonly string[] = [
  "test/src/benchmarks/motion",
  "test/src/fixtures/e2e-template-sdk/internal",
  "test/src/internal/people",
];

/** Entries of the gallery, which an older checkout may export elsewhere. */
const GALLERY: ReadonlyMap<string, string> = new Map([
  ["@automovie/gallery", "gallery/src/index.ts"],
  ["@automovie/gallery/compute", "gallery/src/compute.ts"],
  ["@automovie/gallery/checks", "gallery/src/checks.ts"],
]);

/**
 * Read the modules of a checkout from its sources, compiled in memory.
 *
 * Both versions run the benchmark of `benchmarkRoot`. Its files keep the path
 * they would have in `root`, so everything they import is that version's own.
 * A package is read by its name, and a file by a path from the benchmark's
 * folder.
 */
function loadSources(
  { root, benchmarkRoot, target }: ISources,
): (
  specifier: string,
) => unknown {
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
      const gallery: string | undefined = GALLERY.get(request);
      if (gallery !== undefined) return path.join(root, gallery);
      try {
        return resolve.call(internals, request, parent, isMain, options);
      } catch (error: unknown) {
        if ((error as NodeJS.ErrnoException).code !== "MODULE_NOT_FOUND")
          throw error;
        const own: string | undefined = packageEntry(root, request);
        if (own !== undefined) return own;
        if (request === "three") return fromRunner.resolve(request);
        if (request === "lz-string")
          return createRequire(path.join(benchmarkRoot, "gallery/package.json")).resolve(request);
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
    if (GALLERY.has(specifier))
      return root === benchmarkRoot ? fromRunner(specifier) : fromRoot(specifier);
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

function isWithin(folder: string, file: string): boolean {
  const relative: string = path.relative(folder, file);
  return !relative.startsWith(`..${path.sep}`) &&
    relative !== ".." &&
    !path.isAbsolute(relative);
}

module.exports = { loadSources };
