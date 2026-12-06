import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { Session } from "node:inspector/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { run } from "node:test";
import { spec } from "node:test/reporters";
import { parseArgs } from "node:util";

import { registerTestModule } from "./src/registerTestModule.mts";
import { workspaceSourcePlugins } from "./src/workspaceSourcePlugins.mts";

interface ICoverageSelection {
  unitRoots: readonly string[] | null;
  scenarios: readonly string[] | null;
}

const root = path.resolve(import.meta.dirname, "../..");
const coverage: ICoverageSelection | undefined =
  process.send !== undefined && process.env.AUTOMOVIE_TEST_COVERAGE_REQUEST
    ? JSON.parse(process.env.AUTOMOVIE_TEST_COVERAGE_REQUEST)
    : undefined;
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    package: { type: "boolean" },
    shard: { type: "string" },
    "test-name-pattern": { type: "string", multiple: true },
  },
});

const packageRoot = values.package ? process.cwd() : undefined;
const owner =
  packageRoot === undefined
    ? undefined
    : path.relative(root, packageRoot).split(path.sep).join("/");
if (
  owner !== undefined &&
  (!/^(?:packages\/[^/]+|config|tooling\/test-runner|website)$/u.test(owner) ||
    !fs.existsSync(path.join(packageRoot!, "package.json")))
)
  throw new Error("Run --package from a workspace package directory.");

const patterns = values["test-name-pattern"];
if (patterns !== undefined) {
  // Node 22's in-process test runner reads name filters at process startup.
  const child = spawnSync(
    process.execPath,
    [
      ...process.execArgv,
      ...patterns.map((pattern) => `--test-name-pattern=${pattern}`),
      process.argv[1]!,
      ...(values.package ? ["--package"] : []),
      ...(values.shard === undefined ? [] : [`--shard=${values.shard}`]),
      "--",
      ...positionals,
    ],
    { stdio: "inherit" },
  );
  if (child.error !== undefined) throw child.error;
  process.exit(child.status ?? 1);
}

const candidates = fs
  .globSync(
    owner === undefined
      ? [
          "config/src/**/*.test.{ts,tsx}",
          "packages/*/src/**/*.test.{ts,tsx}",
          "tooling/test-runner/src/**/*.test.{ts,tsx}",
          "tooling/**/*.test.{ts,tsx}",
        ]
      : `${owner}/src/**/*.test.{ts,tsx}`,
    { cwd: root },
  )
  .filter((file) => !path.basename(file).startsWith("test_"));
const compileOnly = /\.types\.test\.tsx?$/u;
const inventory = new Set(
  candidates
    .filter((file) => !compileOnly.test(file))
    .map((file) => path.resolve(root, file))
    .sort(),
);
let files =
  positionals.length === 0
    ? [...inventory].filter(
        (file) =>
          coverage === undefined ||
          coverage.unitRoots?.some((folder) =>
            file.startsWith(folder + path.sep),
          ),
      )
    : [
        ...new Set(
          positionals.flatMap((selection) => {
            const local = path.resolve(packageRoot ?? root, selection);
            const target =
              inventory.has(local) || fs.existsSync(local)
                ? local
                : path.resolve(root, selection);
            if (inventory.has(target)) return [target];
            // A folder selects every suite beneath it.
            const nested = [...inventory].filter((file) =>
              file.startsWith(target + path.sep),
            );
            if (nested.length === 0)
              throw new Error(
                `Unknown unit test file or folder: ${path.relative(root, target)}.`,
              );
            return nested;
          }),
        ),
      ];

if (values.shard !== undefined) {
  const shard = /^(\d+)\/(\d+)$/u.exec(values.shard);
  const index = Number(shard?.[1]);
  const count = Number(shard?.[2]);
  if (!Number.isSafeInteger(count) || count < 1 || index >= count)
    throw new Error("--shard requires a zero-based index smaller than its count.");
  files = files.sort().filter((_file, position) => position % count === index);
}

const scenarios = new Map<string, string>();
if (coverage?.scenarios != null) {
  const [{ parseScenarioSelection }, { selectScenarioNames }, { discoverScenarioInventory }, { isScenarioCoverageComponent }] = await Promise.all([
    import("#scenario-selection/parseScenarioSelection"),
    import("#scenario-selection/selectScenarioNames"),
    import("./src/discoverScenarioInventory.ts"),
    import("./src/isScenarioCoverageComponent.ts"),
  ]);
  const request = parseScenarioSelection(coverage.scenarios);
  const scenarioInventory = await discoverScenarioInventory(root, request);
  const packages = new Set(
    fs
      .globSync("packages/*/evidence.config.ts", { cwd: root })
      .map((file) => path.basename(path.dirname(file))),
  );
  for (const name of selectScenarioNames(request, [...scenarioInventory.keys()], (id) =>
    isScenarioCoverageComponent(scenarioInventory.get(id)!, packages),
  ))
    scenarios.set(name, path.resolve(root, scenarioInventory.get(name)!.file));
}

if (files.length === 0 && scenarios.size === 0) {
  const hasNameFilter = process.execArgv.some((arg) =>
    arg.startsWith("--test-name-pattern="),
  );
  if (owner !== undefined && inventory.size === 0 && !hasNameFilter) {
    const typeFiles = candidates.filter((file) => compileOnly.test(file)).length;
    const detail = typeFiles === 0 ? "" : ` (${typeFiles} compile-only)`;
    console.log(`No runtime unit suites in ${owner}${detail}.`);
  } else if (values.shard !== undefined)
    console.log(`No unit files in shard ${values.shard}.`);
  else throw new Error("No tests were selected.");
} else {
  const input = files.map((file) => `import ${JSON.stringify(file)};`);
  if (scenarios.size !== 0) {
    input.push('import { test as registerScenario } from "node:test";');
    for (const [name, file] of scenarios) {
      input.push(`import { ${name} } from ${JSON.stringify(file)};`);
      input.push(`registerScenario(${JSON.stringify(name)}, ${name});`);
    }
  }
  const { outputFiles } = await build({
    absWorkingDir: root,
    stdin: {
      contents: input.join("\n"),
      resolveDir: root,
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    target: "node22",
    jsx: "automatic",
    sourcemap: coverage === undefined ? "inline" : false,
    treeShaking: coverage === undefined,
    plugins: workspaceSourcePlugins,
    banner: {
      js: [
        'import { createRequire as __unitCreateRequire } from "node:module";',
        'import { fileURLToPath as __unitFileURLToPath } from "node:url";',
        'import { dirname as __unitDirname } from "node:path";',
        'const __filename = __unitFileURLToPath(import.meta.url);',
        'const __dirname = __unitDirname(__filename);',
        `const require = __unitCreateRequire(${JSON.stringify(path.join(import.meta.dirname, "package.json"))});`,
      ].join("\n"),
    },
  });

  // A virtual entry lets Node load the shared graph through its test runner.
  const entry = path.join(root, ".unit-selection.mjs");
  const source = outputFiles[0]!.text;
  const module = registerTestModule(entry, source);
  const session = coverage === undefined ? undefined : new Session();
  try {
    if (session !== undefined) {
      session.connect();
      await session.post("Profiler.enable");
      await session.post("Profiler.startPreciseCoverage", {
        callCount: true,
        detailed: true,
      });
    }
    const tests = run({
      files: [entry],
      isolation: "none",
    });
    tests.on("test:fail", () => {
      process.exitCode = 1;
    });
    tests.on("test:summary", ({ counts, file }) => {
      if (file === undefined && counts.passed === 0 && counts.failed === 0) {
        console.error("The selection ran no unit tests.");
        process.exitCode = 1;
      }
    });
    await pipeline(tests.compose(spec), process.stdout, { end: false });
    if (session !== undefined) {
      const { result } = await session.post("Profiler.takePreciseCoverage");
      const script = result.find((entry) => entry.url === module.url);
      if (script === undefined) throw new Error("V8 did not record the unit bundle.");
      await new Promise<void>((resolve, reject) =>
        process.send!({ source, functions: script.functions }, (error) =>
          error === null ? resolve() : reject(error),
        ),
      );
    }
  } finally {
    session?.disconnect();
    module.deregister();
  }
}
