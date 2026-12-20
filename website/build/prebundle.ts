// Pre-bundle the workspace packages into single ESM modules under
// `.next-workspace/` before `next build`, so webpack compiles one module per
// entry instead of tens of thousands of TypeScript leaves across both the server
// and client graphs.
//
//   pnpm run build:prebundle
//
// Files that declare a TypeScript `namespace` still go through TypeScript's
// `transpileModule` so cross-block namespace references stay qualified.
import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const SITE: string = path.resolve(__dirname, "..");
const REPO: string = path.resolve(SITE, "..");
const OUT: string = path.join(SITE, ".next-workspace");

/** Workspace entries bundled for Next's webpack build. */
const ENTRIES: readonly {
  readonly specifier: string;
  readonly file: string;
  readonly entry: string;
}[] = [
  {
    specifier: "@automovie/interface",
    file: "interface.mjs",
    entry: "packages/interface/src/index.ts",
  },
  {
    specifier: "@automovie/core",
    file: "engine.mjs",
    entry: "packages/core/src/index.ts",
  },
  {
    specifier: "@automovie/geometry",
    file: "geometry.mjs",
    entry: "packages/geometry/src/index.ts",
  },
  {
    specifier: "@automovie/physics",
    file: "physics.mjs",
    entry: "packages/physics/src/index.ts",
  },
  {
    specifier: "@automovie/kinematics",
    file: "kinematics.mjs",
    entry: "packages/kinematics/src/index.ts",
  },
  {
    specifier: "@automovie/film",
    file: "film.mjs",
    entry: "packages/film/src/index.ts",
  },
  {
    specifier: "@automovie/compiler",
    file: "compiler.mjs",
    entry: "packages/compiler/src/index.ts",
  },
  {
    specifier: "@automovie/exchange",
    file: "exchange.mjs",
    entry: "packages/exchange/src/index.ts",
  },
  {
    specifier: "@automovie/human",
    file: "human.mjs",
    entry: "packages/human/src/index.ts",
  },
  {
    specifier: "@automovie/archetypes",
    file: "archetypes.mjs",
    entry: "packages/archetypes/src/index.ts",
  },
  {
    specifier: "@automovie/motions",
    file: "motions.mjs",
    entry: "packages/motions/src/index.ts",
  },
  {
    specifier: "@automovie/recovery",
    file: "recovery.mjs",
    entry: "packages/recovery/src/index.ts",
  },
  {
    specifier: "@automovie/recovery/photo",
    file: "recovery-photo.mjs",
    entry: "packages/recovery/src/photo/index.ts",
  },
  {
    specifier: "@automovie/render",
    file: "render.mjs",
    entry: "packages/render/src/index.ts",
  },
  {
    specifier: "@automovie/viewer",
    file: "viewer.mjs",
    entry: "packages/viewer/src/index.ts",
  },
  {
    specifier: "@automovie/gallery",
    file: "gallery.mjs",
    entry: "gallery/src/index.ts",
  },
  {
    specifier: "@automovie/gallery/compute",
    file: "gallery-compute.mjs",
    entry: "gallery/src/compute.ts",
  },
];

const WORKSPACE_SPECIFIERS: ReadonlySet<string> = new Set(
  ENTRIES.map((item) => item.specifier),
);

/** Runtime packages owned by `@automovie/website` that webpack shares once. */
const SHARED_EXTERNALS: ReadonlySet<string> = new Set([
  "lz-string",
  "react",
  "react-dom",
  "three",
]);

function isSharedExternal(specifier: string): boolean {
  if (WORKSPACE_SPECIFIERS.has(specifier)) return true;
  if (specifier.startsWith("node:")) return true;
  if (SHARED_EXTERNALS.has(specifier)) return true;
  for (const root of SHARED_EXTERNALS)
    if (specifier.startsWith(`${root}/`)) return true;
  return false;
}

const COMPILER_OPTIONS: ts.CompilerOptions = {
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2022,
  sourceMap: false,
  esModuleInterop: true,
};

function workspacePlugin(): esbuild.Plugin {
  return {
    name: "automovie-workspace",
    setup(build): void {
      // Rewrite `#three-addon/*` (from `@automovie/render`'s package imports)
      // to `three/examples/jsm/*.js` so webpack shares one `three` install.
      build.onResolve({ filter: /^#three-addon\// }, (args) => ({
        path: `three/examples/jsm/${args.path.slice("#three-addon/".length)}.js`,
        external: true,
      }));

      // Keep sibling workspace bundles and shared site dependencies external.
      build.onResolve({ filter: /^[^./]/ }, (args) => {
        if (isSharedExternal(args.path))
          return { path: args.path, external: true };
        return undefined;
      });

      // Transpile TypeScript files containing `namespace` through `tsc` so
      // cross-block namespace references remain qualified.
      build.onLoad({ filter: /\.tsx?$/ }, async (args) => {
        if (args.path.split(/[\\/]/).includes("node_modules"))
          return undefined;
        const source: string = await fs.promises.readFile(args.path, "utf8");
        if (!/\bnamespace\s+/.test(source)) return undefined;
        const result: ts.TranspileOutput = ts.transpileModule(source, {
          fileName: args.path,
          compilerOptions: COMPILER_OPTIONS,
        });
        return {
          contents: result.outputText,
          loader: "js",
          resolveDir: path.dirname(args.path),
        };
      });
    },
  };
}

async function main(): Promise<void> {
  const started: number = Date.now();
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const plugin: esbuild.Plugin = workspacePlugin();
  await Promise.all(
    ENTRIES.map(async (item): Promise<void> => {
      await esbuild.build({
        entryPoints: [path.join(REPO, item.entry)],
        outfile: path.join(OUT, item.file),
        bundle: true,
        format: "esm",
        platform: "neutral",
        mainFields: ["module", "main"],
        target: "es2022",
        sourcemap: false,
        logLevel: "warning",
        plugins: [plugin],
      });
    }),
  );
  const seconds: string = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`prebundle: ${ENTRIES.length} workspace modules in ${seconds}s`);
}

main().catch((error: unknown): never => {
  console.error(error);
  process.exit(1);
});
