import { fork } from "node:child_process";
import fs from "node:fs";
import type { Profiler } from "node:inspector";
import path from "node:path";

import { repositoryRoot } from "../support/evidence/repositoryRoot";
import type { IModuleCoverage } from "./IModuleCoverage";
import { listUnloadedCoverage } from "./listUnloadedCoverage";
import { measureModuleCoverage } from "./measureModuleCoverage";

/** The options this report takes before the runner's own selection. */
interface IOptions {
  /** The directories whose modules are reported, absolute, forward slashes. */
  roots: string[];

  /** Where to write the whole report as JSON, or null. */
  json: string | null;

  /** Whether to print each module's unreached functions and arms. */
  missed: boolean;

  /** The selection handed to the test runner. */
  selection: string[];
  /** Exact paths to colocated suites, resolved from the repository root. */
  units: string[];
}

/** One bundle and its V8 ranges, delivered by the Node unit runner. */
interface IUnitReading {
  source: string;
  functions: Profiler.FunctionCoverage[];
}

/**
 * Function and branch coverage of package directories by the selected tests.
 * Run `pnpm test:coverage --root
 * <path> [--root <path>...] [--missed] [--json <file>] [--include <terms>...]
 * [--exclude <terms>...] [--unit <file>]...`, with repository-relative paths.
 * Without a selection, use package component scenarios and the colocated
 * suites under the reported roots. An explicit selection runs only the
 * scenarios or unit suites requested.
 *
 * Use one in-memory bundle with tree shaking disabled. The Node runner sends
 * the bundle and its precise V8 ranges together. Attribute coverage to the
 * source modules and count unimported production functions and arms as
 * unreached.
 *
 * The report lists each module with targets, sorted by path, its reached
 * functions and branch arms over their totals, then each root's totals. The
 * process exits with the runner's status, so a failing test fails the report.
 */
async function main(): Promise<void> {
  const options: IOptions = parse(process.argv.slice(2));
  const root: string = repositoryRoot();
  const tests: string = path.join(root, "tooling", "test-runner");
  const result: { status: number; reading?: IUnitReading } =
    await runCoverage(options, tests);
  const modules: IModuleCoverage[] = collect(options, root, result.reading);
  print(options, root, modules);
  if (options.json !== null)
    fs.writeFileSync(
      options.json,
      JSON.stringify({ roots: options.roots, modules }, null, 2),
    );
  process.exitCode = result.status;
}

/** Read the measured bundle and ranges from the isolated test process. */
function runCoverage(
  options: IOptions,
  tests: string,
): Promise<{ status: number; reading?: IUnitReading }> {
  return new Promise((resolve, reject): void => {
    const child = fork(path.join(tests, "unit.config.mts"), options.units, {
      cwd: tests,
      execArgv: [],
      stdio: ["ignore", "inherit", "inherit", "ipc"],
      env: {
        ...runnerEnvironment(),
        AUTOMOVIE_TEST_COVERAGE_REQUEST: JSON.stringify({
          unitRoots:
            options.selection.length !== 0 && options.units.length === 0
              ? null
              : options.roots.map((root: string): string =>
                  fs.statSync(root, { throwIfNoEntry: false })?.isFile()
                    ? path.dirname(path.resolve(root))
                    : path.resolve(root),
                ),
          scenarios:
            options.units.length !== 0 && options.selection.length === 0
              ? null
              : options.selection,
        }),
      },
    });
    let reading: IUnitReading | undefined;
    child.once("message", (message): void => {
      reading = message as IUnitReading;
    });
    child.once("error", reject);
    child.once("close", (status: number | null): void => {
      resolve({ status: status ?? 1, reading });
    });
  });
}

/**
 * This process's environment without the source loader ttsx put on
 * `NODE_OPTIONS`: ttsx records the value it received and the one it gave in
 * `TTSX_NODE_OPTIONS_RECORD` as `[received, given]`, and while the given value
 * is still in force the received one is restored, so the runner loads its
 * `.mts` config by Node's own type stripping and the bundle as plain modules.
 */
function runnerEnvironment(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  const record: string | undefined = env.TTSX_NODE_OPTIONS_RECORD;
  if (record === undefined) return env;
  const [received, given]: [string, string] = JSON.parse(record);
  if (env.NODE_OPTIONS === given)
    if (received.trim() === "") delete env.NODE_OPTIONS;
    else env.NODE_OPTIONS = received;
  delete env.TTSX_NODE_OPTIONS_RECORD;
  return env;
}

/** Coverage options and the remaining test runner arguments. */
function parse(argv: readonly string[]): IOptions {
  const options: IOptions = {
    roots: [],
    json: null,
    missed: false,
    selection: [],
    units: [],
  };
  for (let i: number = 0; i < argv.length; ++i) {
    const argument: string = argv[i]!;
    if (argument === "--root" || argument === "--json" || argument === "--unit") {
      const value: string | undefined = argv[++i];
      if (value === undefined) throw new Error(`${argument} needs a path`);
      if (argument === "--json")
        options.json = path.resolve(repositoryRoot(), value);
      else if (argument === "--unit") options.units.push(value);
      else options.roots.push(normal(path.resolve(repositoryRoot(), value)));
    } else if (argument === "--missed") options.missed = true;
    else options.selection.push(argument);
  }
  if (options.roots.length === 0)
    throw new Error("Name at least one --root directory to report");
  return options;
}

/** Every module under the roots, read from the run's coverage. */
function collect(
  options: IOptions,
  repository: string,
  reading: IUnitReading | undefined,
): IModuleCoverage[] {
  const merged: Map<string, IModuleCoverage> = new Map();
  if (reading !== undefined)
    for (const module of measureModuleCoverage(
      reading.source,
      reading.functions,
      (comment: string): string | null => {
        const file: string = normal(path.resolve(repository, comment));
        return isProductionSource(file, repository) &&
          options.roots.some((r: string): boolean => within(r, file))
          ? file
          : null;
      },
    ))
      merge(merged, module);
  for (const r of options.roots)
    for (const file of sources(r, repository))
      if (!merged.has(file)) {
        const module: IModuleCoverage = listUnloadedCoverage(file);
        if (module.functions.length + module.branches.length !== 0)
          merged.set(file, module);
      }
  return [...merged.values()]
    .filter(
      (module: IModuleCoverage): boolean =>
        module.functions.length + module.branches.length !== 0,
    )
    .sort((a: IModuleCoverage, b: IModuleCoverage): number =>
      a.file < b.file ? -1 : a.file > b.file ? 1 : 0,
    );
}

/** Add one reading of a module, reaching an arm when either reading did. */
function merge(
  merged: Map<string, IModuleCoverage>,
  module: IModuleCoverage,
): void {
  const known: IModuleCoverage | undefined = merged.get(module.file);
  if (known === undefined) {
    merged.set(module.file, module);
    return;
  }
  for (const key of ["functions", "branches"] as const)
    if (known[key].length === module[key].length)
      module[key].forEach(
        (target: IModuleCoverage.ITarget, i: number): void => {
          if (target.covered) known[key][i]!.covered = true;
        },
      );
}

/** Whether a file is a root or lies under it. */
function within(root: string, file: string): boolean {
  return file === root || file.startsWith(`${root}/`);
}

/** Test definitions and fixtures do not belong in production coverage. */
function isProductionSource(file: string, repository: string): boolean {
  return !(
    /\.test\.tsx?$/u.test(file) ||
    /^(?:packages\/[^/]+\/test|tooling\/test-runner\/src\/(?:features|fixtures|support))\//u.test(
      normal(path.relative(repository, file)),
    )
  );
}

/**
 * Every TypeScript source a root names, without declarations: the file itself
 * or every file under the directory.
 */
function sources(directory: string, repository: string): string[] {
  if (!fs.existsSync(directory)) return [];
  if (fs.statSync(directory).isFile())
    return isProductionSource(directory, repository) ? [directory] : [];
  return fs
    .readdirSync(directory, { recursive: true, encoding: "utf8" })
    .map((relative: string): string => normal(path.join(directory, relative)))
    .filter(
      (file: string): boolean =>
        /\.tsx?$/u.test(file) &&
        !file.endsWith(".d.ts") &&
        !file.includes("/node_modules/") &&
        isProductionSource(file, repository),
    );
}

/** Print the modules and each root's totals. */
function print(
  options: IOptions,
  root: string,
  modules: readonly IModuleCoverage[],
): void {
  function share(targets: readonly IModuleCoverage.ITarget[]): string {
    const reached: number = targets.filter(
      (target: IModuleCoverage.ITarget): boolean => target.covered,
    ).length;
    const rate: string =
      targets.length === 0
        ? "   -  "
        : `${((100 * reached) / targets.length).toFixed(1).padStart(5)}%`;
    return `${`${reached}/${targets.length}`.padStart(9)} ${rate}`;
  }
  const top: string = normal(root);
  console.log("\n        functions          branches   module");
  for (const module of modules) {
    console.log(
      `${share(module.functions)}  ${share(module.branches)}   ${path.posix.relative(top, module.file)}${module.loaded ? "" : " (not loaded)"}`,
    );
    if (options.missed)
      for (const target of [...module.functions, ...module.branches])
        if (!target.covered) console.log(`      missed ${target.name}`);
  }
  for (const r of options.roots) {
    const under: IModuleCoverage[] = modules.filter(
      (module: IModuleCoverage): boolean => within(r, module.file),
    );
    const loaded: number = under.filter(
      (module: IModuleCoverage): boolean => module.loaded,
    ).length;
    const functions: IModuleCoverage.ITarget[] = under.flatMap(
      (module: IModuleCoverage): IModuleCoverage.ITarget[] => module.functions,
    );
    const branches: IModuleCoverage.ITarget[] = under.flatMap(
      (module: IModuleCoverage): IModuleCoverage.ITarget[] => module.branches,
    );
    console.log(
      `\n${path.posix.relative(top, r)}: functions ${share(functions).trim()}, branches ${share(branches).trim()}, ${loaded} of ${under.length} modules loaded`,
    );
  }
}

/** A path with forward slashes. */
function normal(file: string): string {
  return file.replace(/\\/gu, "/");
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
