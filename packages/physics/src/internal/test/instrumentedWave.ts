import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as path from "node:path";

import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import type { encloseTrigError } from "../fluid-waves/encloseTrigError";
import type { screenTrigCosineError } from "../fluid-waves/screenTrigCosineError";
import type { AutoMovieGeometryMath } from "@automovie/geometry";

/** Counts of calls through the production directed-operation bindings. */
export interface IDirectedCalls {
  calls: number;
}

/** The production modules loaded from a test-only instrumented bundle. */
export interface IInstrumentedWave {
  readonly AutoMoviePhysicsFluidWaves: typeof AutoMoviePhysicsFluidWaves;
  readonly AutoMovieGeometryMath: typeof AutoMovieGeometryMath;
  readonly encloseTrigError: typeof encloseTrigError;
  readonly screenTrigCosineError: typeof screenTrigCosineError;
  readonly directedCalls: IDirectedCalls;
}

interface IOnLoadArgs {
  readonly path: string;
}

interface IOnLoadResult {
  readonly contents: string;
  readonly loader: "ts";
}

interface IPluginBuild {
  onLoad(
    options: { readonly filter: RegExp },
    callback: (args: IOnLoadArgs) => IOnLoadResult | undefined,
  ): void;
}

interface IBuildOptions {
  readonly stdin: { readonly contents: string; readonly resolveDir: string; readonly loader: "ts" };
  readonly bundle: true;
  readonly format: "esm";
  readonly platform: "node";
  readonly write: false;
  readonly logLevel: "silent";
  readonly absWorkingDir: string;
  readonly plugins: readonly {
    readonly name: string;
    readonly setup: (build: IPluginBuild) => void;
  }[];
}

interface IEsbuild {
  build(options: IBuildOptions): Promise<{
    readonly outputFiles?: readonly { readonly text: string }[];
  }>;
}

interface IGlobalCounter {
  __automovieDirectedCalls?: { calls: number; depth: number };
}

function loadEsbuild(root: string): IEsbuild {
  const from = (file: string): NodeJS.Require => createRequire(fs.realpathSync(file));
  const tested: NodeJS.Require = createRequire(path.join(root, "package.json"));
  const vitest: NodeJS.Require = from(tested.resolve("vitest/package.json"));
  return from(vitest.resolve("vite/package.json"))("esbuild") as IEsbuild;
}

const ALIASES: ReadonlyMap<string, string> = new Map([
  ["src/internal/clearance/lowerSum.ts", "lowerSum"],
  ["src/internal/clearance/upperSum.ts", "upperSum"],
  ["src/internal/clearance/upperProduct.ts", "upperProduct"],
  ["src/internal/clearance/upperDiv.ts", "upperDiv"],
  ["src/internal/fluid-waves/lowerProduct.ts", "lowerProduct"],
  ["src/internal/fluid-waves/lowerDiv.ts", "lowerDiv"],
]);

const ENTRY: string = [
  'export { AutoMoviePhysicsFluidWaves } from "./src/fluid/AutoMoviePhysicsFluidWaves.ts";',
  'export { encloseTrigError } from "./src/internal/fluid-waves/encloseTrigError.ts";',
  'export { screenTrigCosineError } from "./src/internal/fluid-waves/screenTrigCosineError.ts";',
  'export { AutoMovieGeometryMath } from "@automovie/geometry";',
].join("\n");

const COUNTER: string =
  "(globalThis as { __automovieDirectedCalls?: { calls: number; depth: number } }).__automovieDirectedCalls!.calls++;\n";
const STATE: string =
  "(globalThis as { __automovieDirectedCalls?: { calls: number; depth: number } }).__automovieDirectedCalls!";

function instrumentAlias(source: string, file: string, expected: string): string {
  const pattern: RegExp =
    /export const (\w+)(?::[^=]+)? =\s*AutoMovieGeometryBinary64Operations\.(\w+);/u;
  const match: RegExpExecArray | null = pattern.exec(source);
  if (!match || match[1] !== expected)
    throw new Error(`Unexpected production alias shape in ${file}`);
  const target: string = match[2]!;
  return [
    'import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";',
    `const __production = AutoMovieGeometryBinary64Operations.${target};`,
    `export const ${expected} = (...args: Parameters<typeof __production>): ReturnType<typeof __production> => {`,
    `  const __state = ${STATE};`,
    "  __state.depth++;",
    "  try {",
    "    return __production(...args);",
    "  } finally {",
    "    __state.depth--;",
    "  }",
    "};",
  ].join("\n");
}

function instrumentMath(source: string): string {
  const pattern: RegExp =
    /(export function adjacentFloat64\(value: number, upper: boolean\): number \{\s*)(return binary64Operations\.adjacentFloat64\(value, upper\);)/u;
  if (!pattern.test(source))
    throw new Error("Unexpected AutoMovieGeometryMath.adjacentFloat64 shape");
  return source.replace(pattern, `$1${COUNTER.trim()}\n    $2`);
}

function instrumentInternalAdjacent(source: string): string {
  const pattern: RegExp =
    /export function adjacentFloat64\(value: number, upper: boolean\): number \{\n/u;
  if (!pattern.test(source))
    throw new Error("Unexpected internal adjacentFloat64 shape");
  return source.replace(
    pattern,
    "$&  if (" + STATE + ".depth > 0) " + COUNTER,
  );
}

async function build(root: string, directedCalls: IDirectedCalls): Promise<IInstrumentedWave> {
  const geometryRoot: string = path.resolve(root, "../geometry");
  const mathFile: string = path.resolve(
    geometryRoot,
    "src/math/algebra/AutoMovieGeometryMath.ts",
  );
  const adjacentFile: string = path.resolve(
    geometryRoot,
    "src/internal/binary64/binary64Operations/adjacentFloat64.ts",
  );
  const aliases: ReadonlyMap<string, string> = new Map(
    [...ALIASES].map(([relative, name]): [string, string] => [
      path.resolve(root, relative),
      name,
    ]),
  );
  const esbuild: IEsbuild = loadEsbuild(root);
  const result = await esbuild.build({
    stdin: { contents: ENTRY, resolveDir: root, loader: "ts" },
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
    logLevel: "silent",
    absWorkingDir: root,
    plugins: [{
      name: "automovie-instrument-directed-operations",
      setup(build): void {
        build.onLoad({ filter: /\.ts$/ }, (args): IOnLoadResult | undefined => {
          const file: string = path.normalize(args.path);
          const alias: string | undefined = aliases.get(file);
          if (alias !== undefined) {
            return {
              contents: instrumentAlias(fs.readFileSync(file, "utf8"), file, alias),
              loader: "ts",
            };
          }
          if (file === path.normalize(mathFile)) {
            return {
              contents: instrumentMath(fs.readFileSync(file, "utf8")),
              loader: "ts",
            };
          }
          if (file === path.normalize(adjacentFile)) {
            return {
              contents: instrumentInternalAdjacent(fs.readFileSync(file, "utf8")),
              loader: "ts",
            };
          }
          return undefined;
        });
      },
    }],
  });
  const output: string | undefined = result.outputFiles?.[0]?.text;
  if (output === undefined) throw new Error("Instrumented wave bundle produced no output");
  const url: string = `data:text/javascript;base64,${Buffer.from(output, "utf8").toString("base64")}`;
  const loaded = await import(/* @vite-ignore */ url) as Omit<IInstrumentedWave, "directedCalls">;
  return { ...loaded, directedCalls };
}

let cached: Promise<IInstrumentedWave> | undefined;

/**
 * Load the production fluid-wave modules from a test-only in-memory bundle
 * that counts calls through the six production directed-operation aliases and
 * `AutoMovieGeometryMath.adjacentFloat64`. The production alias files are
 * instrumented at their existing bindings; no module is replaced and no
 * production hook is added.
 */
export function loadInstrumentedWave(): Promise<IInstrumentedWave> {
  if (cached !== undefined) return cached;
  const root: string = process.cwd();
  (globalThis as IGlobalCounter).__automovieDirectedCalls = { calls: 0, depth: 0 };
  const state = (globalThis as IGlobalCounter).__automovieDirectedCalls!;
  const counter: IDirectedCalls = {
    get calls() { return state.calls; },
    set calls(value: number) { state.calls = value; },
  };
  cached = build(root, counter);
  return cached;
}
