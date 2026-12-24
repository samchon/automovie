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

import {
  type IWorkspaceBundle,
  workspaceBundles,
} from "../src/workspace/workspaceBundles";

const SITE: string = path.resolve(__dirname, "..");
const OUT: string = path.join(SITE, ".next-workspace");

/** The workspace modules bundled for Next's webpack build. */
const BUNDLES: readonly IWorkspaceBundle[] = workspaceBundles(SITE);

const WORKSPACE_SPECIFIERS: ReadonlySet<string> = new Set(
  BUNDLES.map(({ specifier }: IWorkspaceBundle): string => specifier),
);

/**
 * The installed packages the site itself needs when it runs. Webpack bundles
 * each once, for the site and for every workspace module that imports it.
 */
const SHARED_EXTERNALS: readonly string[] = Object.keys(
  (
    JSON.parse(fs.readFileSync(path.join(SITE, "package.json"), "utf8")) as {
      dependencies: Record<string, string>;
    }
  ).dependencies,
).filter((name: string): boolean => !WORKSPACE_SPECIFIERS.has(name));

function isSharedExternal(specifier: string): boolean {
  if (WORKSPACE_SPECIFIERS.has(specifier)) return true;
  if (specifier.startsWith("node:")) return true;
  return SHARED_EXTERNALS.some(
    (name: string): boolean =>
      specifier === name || specifier.startsWith(`${name}/`),
  );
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
    BUNDLES.map(async ({ source, file }: IWorkspaceBundle): Promise<void> => {
      await esbuild.build({
        entryPoints: [source],
        outfile: path.join(OUT, file),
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
  console.log(`prebundle: ${BUNDLES.length} workspace modules in ${seconds}s`);
}

main().catch((error: unknown): never => {
  console.error(error);
  process.exit(1);
});
