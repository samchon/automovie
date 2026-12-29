import type { Profiler } from "node:inspector/promises";

import type { IMotionRow } from "./IMotionRow.ts";
import type { IMotionWorkload } from "./IMotionWorkload.ts";

const { createRequire }: typeof import("node:module") = require("node:module");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");
const { parseArgs }: typeof import("node:util") = require("node:util");
const { nodeTarget }: typeof import("@automovie/config/node-target") = require(
  "@automovie/config/node-target",
);

const { loadSources }: {
  loadSources(
    sources: {
      root: string; benchmarkRoot: string; target: string; tree?: string; overlay?: readonly string[];
      sessions?: boolean; plan?: boolean; loose?: boolean;
      instrument?: (file: string, contents: string) => string;
    },
  ): Promise<ILoaded>;
} = require("./loadSources.cts");

/** The modules of the version under test, and where the functions of their bundle stand. */
interface ILoaded {
  readonly read: IMotionWorkload.IRead;
  locate(
    url: string,
    line: number,
    column: number,
  ): { url: string; line: number };
}

interface IEsbuild {
  readonly version: string;
}

/** A workload with the values its inputs take. */
interface IRun {
  readonly workload: IMotionWorkload;
  readonly chosen: readonly string[];
  readonly seed: number;

  /** Commit or tree whose packages are measured. Absent, the files on disk are. */
  readonly tree?: string;

  /** Sources taken from disk over those of `tree`, by their path from the root. */
  readonly overlay: readonly string[];

  /** The counts that have to stand in every row. Absent, no work is counted. */
  readonly counts?: readonly string[];
  /** Mark the particular call sites of the cast comparison in a counted bundle. */
  readonly castCounts: boolean;
}

// Run one workload of `workloads/` over its inputs, one JSON line per result:
//   pnpm --filter @automovie/test exec node (Join-Path $PWD 'test/src/benchmarks/motion/run.cts') --workload cast --seed 307
// `--input name=v1,v2` replaces the values of an input and can be repeated.
// `--profile` samples the processor.
// `--owner-counts` adds to each row how often the compiler ran and used again each of its
// queries, such as `stagingCompilation.pose.execute` and `stagingCompilation.pose.reuse`.
// `--count <name>` does the same and fails when that count is missing. It can be repeated.
// `--cast-counts` counts the direct correction calls in cast and the renewed rounds,
// across all its preparations, including the repeated and edited ones.
// With garment-fit either count option records the stages of the fit.
// `--workload reach --owner-counts --tree <revision>` counts corrections at target seconds
// in the four original glass cases from the parent of b6195a79fa1.
// Take times from a run that counts nothing.
// `--tree <revision>` measures the packages of a commit or tree and not the files on disk, and
// `--overlay <file>` takes a source from disk all the same. It can be repeated.
// `--overlay <folder/>` replaces that source subtree, including deletions.
// Prefix either path with `<revision>:` to read it from a 7–40 digit commit hash,
// optionally followed by `^` for its first parent.
// `--overlay 1624f00ae6:@loose` takes just the twelve paths of the loose site comparison.
// AUTOMOVIE_BENCHMARK_SOURCE_ROOT names another checkout to measure.
const benchmarkRoot: string = path.resolve(__dirname, "../../../..");
const root: string = path.resolve(
  process.env.AUTOMOVIE_BENCHMARK_SOURCE_ROOT ?? benchmarkRoot,
);
const fromRunner: NodeJS.Require = createRequire(
  path.join(benchmarkRoot, "test/package.json"),
);

function print(stage: string, fields: object): void {
  console.log(JSON.stringify({ stage, ...fields }));
}

/** Print what stopped one input, so that the others still run. */
function printError(fields: object, error: unknown): void {
  process.exitCode = 1;
  print("error", {
    ...fields,
    message: error instanceof Error ? error.message : JSON.stringify(error),
  });
  console.error(error);
}

function readSeed(text: string): number {
  const seed: number = Number(text);
  if (!/^\d+$/u.test(text) || seed > 0xffffffff)
    throw new Error("Expected an unsigned 32-bit seed");
  return seed;
}

/** Load the version under test and return the work of every input, and where its functions stand. */
async function prepareInputs(
  { workload, chosen, seed, tree, overlay, counts, castCounts }: IRun,
): Promise<{ readonly work: () => Promise<void>; readonly locate: ILoaded["locate"] }> {
  const { planInputs } = await import("./internal/planInputs.ts");
  const { expandOverlay } = await import("./internal/expandOverlay.ts");
  const { measure } = await import("./internal/measure.ts");
  const { InputFailure } = await import("./internal/InputFailure.ts");
  const { runInput } = await import("./internal/runInput.ts");
  const inputs = planInputs(workload, chosen);
  const target: string = nodeTarget(path.join(benchmarkRoot, "test"));
  const expanded = await expandOverlay(
    workload.name === "reach"
      ? [...overlay, "b6195a79fa1^:packages/compiler/src/internal/test/trial/"]
      : overlay,
  );
  const { markWorkload } = await import("./internal/markWorkload.ts");
  const markers = await markWorkload(workload.name, counts, castCounts);
  const before: number = performance.now();
  const { read, locate }: ILoaded = await loadSources({
    root,
    benchmarkRoot,
    target,
    tree,
    overlay: expanded,
    instrument: markers?.instrument,
    sessions: workload.name === "sessions",
    plan: workload.name === "plan",
    loose: workload.name === "loose",
  });
  const bundleMs: number = performance.now() - before;
  const load = measure((): unknown => workload.load(read));
  const marked = markers?.finish();
  print("module-load", {
    workload: workload.name,
    revision: tree ?? "working copy",
    inputs, target, overlay: expanded, counts: counts ?? null, castCounts,
    threads: os.availableParallelism(),
    seed,
    node: process.version,
    v8: process.versions.v8,
    esbuild: (fromRunner("esbuild") as IEsbuild).version,
    cpu: os.cpus()[0]?.model,
    bundleMs,
    ...load.timing,
  });
  const work = async (): Promise<void> => {
    for (const plan of inputs) {
      const { input } = plan;
      try {
        const work = await runInput(
          workload,
          load.value,
          plan,
          seed,
          counts,
          (row: IMotionRow): void => {
            if (row.outcome !== "measured") process.exitCode = 1;
            print("row", marked ? { ...row, marked } : row);
          },
          (error: Error, label?: string): void =>
            printError({ workload: workload.name, input, case: label }, error),
          counts && workload.name === "sessions"
            ? (phase: string, label?: string) =>
                print("progress", {
                  workload: workload.name,
                  input,
                  phase,
                  case: label,
                  elapsedMs: performance.now() - before,
                })
            : undefined,
        );
        if (work) print("work-total", { workload: workload.name, input, work });
      } catch (error: unknown) {
        printError(
          {
            workload: workload.name,
            input,
            ...(error instanceof InputFailure && error.progress),
          },
          error,
        );
      }
    }
  };
  return { work, locate };
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      workload: { type: "string", default: "cast" },
      input: { type: "string", multiple: true, default: [] },
      seed: { type: "string", default: "307" },
      tree: { type: "string" },
      overlay: { type: "string", multiple: true, default: [] },
      profile: { type: "boolean", default: false },
      "owner-counts": { type: "boolean", default: false },
      "cast-counts": { type: "boolean", default: false },
      count: { type: "string", multiple: true, default: [] },
    },
  });
  const { readWorkloads } = await import("./internal/readWorkloads.ts");
  const workloads: ReadonlyMap<string, IMotionWorkload> = await readWorkloads(
    path.join(__dirname, "workloads"),
    ["sessions", "plan", "footing", "loose"].includes(values.workload),
  );
  const workload: IMotionWorkload | undefined = values.workload === "reach"
    ? (await import("./internal/reach.ts")).reach
    : workloads.get(values.workload);
  if (workload === undefined)
    throw new Error(`Unknown workload ${values.workload}. There are ${[...workloads.keys()].join(", ")}.`);
  const castCounts = values["cast-counts"];
  if (castCounts && workload.name !== "cast")
    throw new Error("--cast-counts needs cast");
  const counted = castCounts ||
    values["owner-counts"] ||
    values.count.length !== 0;
  if (values.profile && counted)
    throw new Error("Record counts and processor profiles separately");
  if (workload.name === "reach" && (!counted || !values.tree))
    throw new Error("Reach needs --owner-counts and --tree");
  const run: IRun = {
    castCounts,
    workload,
    chosen: values.input,
    seed: readSeed(values.seed),
    tree: values.tree,
    overlay: values.overlay,
    ...(counted && { counts: values.count }),
  };
  const { recordCpuProfile } = await import("./internal/recordCpuProfile.ts");
  const { summarizeCpuProfile } = await import(
    "./internal/summarizeCpuProfile.ts"
  );
  const { work, locate } = await prepareInputs(run);
  if (!values.profile) return await work();
  const profile: Profiler.Profile = await recordCpuProfile(work);
  print("cpu-profile", {
    workload: workload.name,
    ...summarizeCpuProfile({
      ...profile,
      nodes: profile.nodes.map((
        node: Profiler.ProfileNode,
      ): Profiler.ProfileNode => {
        const { callFrame } = node;
        const { url, line } = locate(callFrame.url, callFrame.lineNumber, callFrame.columnNumber);
        return { ...node, callFrame: { ...callFrame, url, lineNumber: line } };
      }),
    }, [root, benchmarkRoot]),
  });
}

main().catch((error: unknown): void => printError({}, error));
