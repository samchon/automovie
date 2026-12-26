import type { Profiler } from "node:inspector/promises";

import type { IMotionRow } from "./IMotionRow.ts";
import type { IMotionWorkload } from "./IMotionWorkload.ts";
import type { countWork } from "./internal/countWork.ts";

const { createRequire }: typeof import("node:module") = require("node:module");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");
const { parseArgs }: typeof import("node:util") = require("node:util");
const { nodeTarget }: typeof import("@automovie/config/node-target") = require(
  "@automovie/config/node-target",
);

const { loadSources }: {
  loadSources(
    sources: { root: string; benchmarkRoot: string; target: string; tree?: string; overlay?: readonly string[] },
  ): Promise<ILoaded>;
} = require("./loadSources.cts");

/** The modules of the version under test, and where the functions of their bundle stand. */
interface ILoaded {
  readonly read: IMotionWorkload.IRead;
  locate(url: string, line: number, column: number): { url: string; line: number };
}

interface IEsbuild {
  readonly version: string;
}

/** A workload with the values its inputs take. */
interface IRun {
  readonly workload: IMotionWorkload;
  readonly chosen: IMotionWorkload.IInputs;
  readonly seed: number;

  /** Commit or tree whose packages are measured. Absent, the files on disk are. */
  readonly tree?: string;

  /** Sources taken from disk over those of `tree`, by their path from the root. */
  readonly overlay: readonly string[];

  /** The counts that have to stand in every row. Absent, no work is counted. */
  readonly counts?: readonly string[];
}

// Run one workload of `workloads/` over its inputs, one JSON line per result:
//   pnpm --filter @automovie/test exec node (Join-Path $PWD 'test/src/benchmarks/motion/run.cts') --workload cast --seed 307
// `--input name=v1,v2` replaces the values of an input and can be repeated.
// `--profile` samples the processor.
// `--owner-counts` adds to each row how often the compiler ran and used again each of its
// queries, such as `stagingCompilation.pose.execute` and `stagingCompilation.pose.reuse`.
// `--count <name>` does the same and fails when that count is missing. It can be repeated.
// Take times from a run that counts nothing.
// `--tree <revision>` measures the packages of a commit or tree and not the files on disk, and
// `--overlay <file>` takes a source from disk all the same. It can be repeated.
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

function readChosen(given: readonly string[]): IMotionWorkload.IInputs {
  return Object.fromEntries(given.map((text: string): [string, string[]] => {
    const match: RegExpExecArray | null = /^([a-zA-Z]+)=(.+)$/u.exec(text);
    if (match === null)
      throw new Error(`Expected --input name=value,value and not ${text}`);
    return [match[1]!, match[2]!.split(",")];
  }));
}

function readSeed(text: string): number {
  const seed: number = Number(text);
  if (!/^\d+$/u.test(text) || seed > 0xffffffff)
    throw new Error("Expected an unsigned 32-bit seed");
  return seed;
}

/** Load the version under test and return the work of every input, and where its functions stand. */
async function prepareInputs(
  { workload, chosen, seed, tree, overlay, counts }: IRun,
): Promise<{ readonly work: () => Promise<void>; readonly locate: ILoaded["locate"] }> {
  const { expandInputs } = await import("./internal/expandInputs.ts");
  const { measure } = await import("./internal/measure.ts");
  const { countWork } = await import("./internal/countWork.ts");
  const inputs: IMotionWorkload.IInput[] = expandInputs(
    workload.inputs,
    chosen,
  );
  const target: string = nodeTarget(path.join(benchmarkRoot, "test"));
  const before: number = performance.now();
  const { read, locate }: ILoaded = await loadSources({ root, benchmarkRoot, target, tree, overlay });
  const bundleMs: number = performance.now() - before;
  const load = measure((): unknown => workload.load(read));
  print("module-load", {
    workload: workload.name,
    seed,
    node: process.version,
    v8: process.versions.v8,
    esbuild: (fromRunner("esbuild") as IEsbuild).version,
    cpu: os.cpus()[0]?.model,
    bundleMs,
    ...load.timing,
  });
  const work = async (): Promise<void> => {
    for (const input of inputs) {
      const counter: countWork.ICounter | undefined = counts && countWork();
      try {
        await workload.run(load.value, {
          input,
          seed,
          observe: counter?.observe,
          report: (reported: IMotionWorkload.IReport): void => {
            if (reported.outcome !== "measured") process.exitCode = 1;
            const row: IMotionRow = {
              ...reported,
              workload: workload.name,
              input,
              ...(counter && { work: counter.read() }),
            };
            print("row", row);
            for (const name of counts ?? [])
              if (row.work?.[name] === undefined)
                printError({ workload: workload.name, input }, new Error(`The count ${name} never fired`));
          },
        });
      } catch (error: unknown) {
        printError({ workload: workload.name, input }, error);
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
      count: { type: "string", multiple: true, default: [] },
    },
  });
  const { readWorkloads } = await import("./internal/readWorkloads.ts");
  const workloads: ReadonlyMap<string, IMotionWorkload> = await readWorkloads(
    path.join(__dirname, "workloads"),
  );
  const workload: IMotionWorkload | undefined = workloads.get(values.workload);
  if (workload === undefined)
    throw new Error(`Unknown workload ${values.workload}. There are ${[...workloads.keys()].join(", ")}.`);
  const run: IRun = {
    workload,
    chosen: readChosen(values.input),
    seed: readSeed(values.seed),
    tree: values.tree,
    overlay: values.overlay,
    ...((values["owner-counts"] || values.count.length !== 0) && { counts: values.count }),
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
      nodes: profile.nodes.map((node: Profiler.ProfileNode): Profiler.ProfileNode => {
        const { callFrame } = node;
        const { url, line } = locate(callFrame.url, callFrame.lineNumber, callFrame.columnNumber);
        return { ...node, callFrame: { ...callFrame, url, lineNumber: line } };
      }),
    }, [root, benchmarkRoot]),
  });
}

main().catch((error: unknown): void => printError({}, error));
