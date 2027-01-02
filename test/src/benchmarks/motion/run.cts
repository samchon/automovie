import type { Profiler } from "node:inspector/promises";

import type { IMotionRow } from "./IMotionRow.ts";
import type { IMotionWorkload } from "./IMotionWorkload.ts";

const { createRequire }: typeof import("node:module") = require("node:module");
const fs: typeof import("node:fs") = require("node:fs");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");
const { parseArgs }: typeof import("node:util") = require("node:util");
const { nodeTarget }: typeof import("@automovie/config") = require(
  "@automovie/config",
);

const { loadSources }: {
  loadSources(
    sources: {
      root: string; benchmarkRoot: string; target: string; tree?: string; overlay?: readonly string[];
      sessions?: boolean; plan?: boolean; loose?: boolean;
      instrument?: (file: string, contents: string) => string;
      instrumentBundle?: (file: string, code: string, target: object) => string;
    },
  ): Promise<ILoaded>;
} = require("./loadSources.cts");

/** The modules of the version under test, and where the functions of their bundle stand. */
interface ILoaded {
  readonly sourceMaps: () => [string, { map: string }][];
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
  readonly profile: boolean;
}

// Run one workload of `workloads/` over its inputs, one JSON line per result:
//   pnpm --filter @automovie/test exec node (Join-Path $PWD 'test/src/benchmarks/motion/run.cts') --workload cast --seed 307
// `--input name=v1,v2` replaces the values of an input and can be repeated.
// `--profile` samples the processor. Set MOTION_PROFILE_DIRECTORY to an empty
// folder to retain stacks and phase boundaries for one local input in CI.
// `--owner-counts` adds to each row how often the compiler ran and used again each of its
// queries, such as `stagingCompilation.pose.execute` and `stagingCompilation.pose.reuse`.
// `--count <name>` does the same and fails when that count is missing. It can be repeated.
// `--cast-counts` counts the direct correction calls in cast and the renewed rounds,
// across all its preparations, including the repeated and edited ones.
// With garment-fit either count option records the stages of the fit.
// `--workload reach --owner-counts --tree <revision>` counts corrections at target seconds
// in the four original glass cases from the parent of b6195a79fa1.
// `--workload human-construction --calls 8` constructs eight people in one process, each
// with another waist. The first is the cold call. `--profile` samples the last one alone.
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

/** Keep the last boundary even if a synchronous request outlives the CI step. */
function phaseWriter(folder: string, baseline = false) {
  return (phase: string, label?: string): void => {
    // The unsampled cast writes only outside the timed preparation and seek loops.
    if (baseline && (phase.endsWith(".reader") || phase.startsWith("verify."))) return;
    if (label && (phase.endsWith(".observed") || phase.endsWith(".findings"))) {
      fs.appendFileSync(path.join(folder, "observations.jsonl"),
        `{"phase":${JSON.stringify(phase)},"value":${label}}\n`);
      if (phase.endsWith(".partial.observed")) return;
      label = undefined;
    }
    const atUs = Number(process.hrtime.bigint() / 1000n);
    const cpuUs = process.cpuUsage();
    const { rss, heapUsed, external, arrayBuffers } = process.memoryUsage();
    fs.appendFileSync(path.join(folder, "phases.jsonl"), JSON.stringify({
      phase, label, atUs, cpuUs, rssBytes: rss, heapBytes: heapUsed,
      externalBytes: external, arrayBufferBytes: arrayBuffers,
      maxRssKiB: process.resourceUsage().maxRSS,
    }) + "\n");
  };
}

/** One new process per construction. Only the diagnostic pass attaches an inspector. */
async function constructHuman(folder: string, profile: boolean, calls: number): Promise<void> {
  const { buildHuman } = await import("./internal/buildHuman.ts");
  const { constructionSources } = await import("./internal/constructionSources.ts");
  const target = nodeTarget(path.join(benchmarkRoot, "test"));
  const instrument = constructionSources(profile);
  const { read, sourceMaps } = await loadSources({
    root, benchmarkRoot, target, instrument,
  });
  const phase = phaseWriter(folder);
  const construct = buildHuman(read, phase);
  function build() {
    if (!profile) return construct();
    const { value, counts } = instrument.measure(construct);
    print("lofts", counts);
    return value;
  }
  const work = async (): Promise<void> => {
    print("bootstrap", {
      fixture: "HUMAN_CAST.hana", detail: "coordinates", profile,
      node: process.version, cpu: os.cpus()[0]?.model, threads: os.availableParallelism(),
      platform: process.platform, arch: process.arch, release: os.release(),
      memoryBytes: os.totalmem(), uptimeMs: process.uptime() * 1000,
    });
    print("mesh", build());
  };
  // Stacks cover the last call alone. Those before it only warm the process.
  for (let call: number = 1; call < calls; ++call) {
    phase("call", String(call));
    print("mesh", build());
  }
  phase("call", String(calls));
  if (!profile) return work();
  const { streamCpuProfile } = await import("./internal/streamCpuProfile.ts");
  print("cpu-profile", await streamCpuProfile(
    work, path.join(__dirname, "internal/collectCpuSamples.ts"),
    { folder, maps: sourceMaps(), roots: [root] },
  ));
}

/** Load the version under test and return the work of every input, and where its functions stand. */
async function prepareInputs(
  { workload, chosen, seed, tree, overlay, counts, castCounts, profile }: IRun,
  folder?: string,
  instrumentBundle?: (file: string, code: string, target: object) => string,
): Promise<{ readonly work: () => Promise<void> } & Pick<ILoaded, "locate" | "sourceMaps">> {
  const { planInputs } = await import("./internal/planInputs.ts");
  const { expandOverlay } = await import("./internal/expandOverlay.ts");
  const { measure } = await import("./internal/measure.ts");
  const { InputFailure } = await import("./internal/InputFailure.ts");
  const { runInput } = await import("./internal/runInput.ts");
  const inputs = planInputs(workload, chosen);
  if (folder && (inputs.length !== 1 || tree || overlay.length || root !== benchmarkRoot))
    throw new Error("Stream one input from the current checkout");
  const target: string = nodeTarget(path.join(benchmarkRoot, "test"));
  const expanded = await expandOverlay(
    workload.name === "reach"
      ? [...overlay, "b6195a79fa1e7477da4c2ed200d2f7224de0aa7d^:packages/compiler/src/internal/test/trial/"]
      : overlay,
  );
  const { markWorkload } = await import("./internal/markWorkload.ts");
  const markers = await markWorkload(workload.name, counts, castCounts);
  const before: number = performance.now();
  const { read, locate, sourceMaps }: ILoaded = await loadSources({
    root,
    benchmarkRoot,
    target,
    tree,
    overlay: expanded,
    instrument: markers?.instrument,
    instrumentBundle,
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
        let modes: Readonly<Record<string, string>> | undefined;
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
          folder ? phaseWriter(folder, workload.name === "cast" && !profile) : counts && workload.name === "sessions"
            ? (phase: string, label?: string) =>
                print("progress", {
                  workload: workload.name,
                  input,
                  phase,
                  case: label,
                  elapsedMs: performance.now() - before,
                })
            : undefined,
          (observed) => { modes = observed; },
        );
        if (work) print("work-total", { workload: workload.name, input, work, modes });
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
  return { work, locate, sourceMaps };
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
      calls: { type: "string", default: "1" },
    },
  });
  if (values.workload === "human-construction") {
    const folder = process.env.MOTION_PROFILE_DIRECTORY;
    if (!folder || root !== benchmarkRoot || values.tree || values.overlay.length ||
      values.input.length || values.count.length || values["owner-counts"] || values["cast-counts"])
      throw new Error("Construct one current Human in a fresh profile directory");
    if (!/^[1-9]\d?$/u.test(values.calls)) throw new Error("Expected 1 to 99 calls");
    fs.writeFileSync(path.join(folder, "phases.jsonl"), "", { flag: "wx" });
    return constructHuman(folder, values.profile, Number(values.calls));
  }
  if (values.calls !== "1") throw new Error("--calls needs human-construction");
  const { readWorkloads } = await import("./internal/readWorkloads.ts");
  const workloads: ReadonlyMap<string, IMotionWorkload> = await readWorkloads(
    path.join(__dirname, "workloads"),
    ["sessions", "plan", "footing", "loose"].includes(values.workload),
  );
  const audit = values.workload === "walk-audit" ? (await import("./internal/walkAudit.ts")).walkAudit : undefined;
  const flat = values.workload === "flat-walk" ? (await import("./internal/flatWalk.ts")).flatWalk : undefined;
  const workload: IMotionWorkload | undefined = values.workload === "reach"
    ? (await import("./internal/reach.ts")).reach
    : audit ?? flat ?? workloads.get(values.workload);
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
    profile: values.profile,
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
  const folder = values.profile || audit || flat || workload.name === "cast" ? process.env.MOTION_PROFILE_DIRECTORY : undefined;
  if (flat && (!folder || counted || values.profile))
    throw new Error("Run a single flat walk in a fresh capture directory without sampling or counters");
  if (audit && (!folder || !values["owner-counts"]))
    throw new Error("Use --owner-counts and an empty MOTION_PROFILE_DIRECTORY for walk-audit");
  const { work, locate, sourceMaps } = await prepareInputs(run, folder, audit?.instrumentBundle);
  if (folder) fs.writeFileSync(path.join(folder, "phases.jsonl"), "", { flag: "wx" });
  if (!values.profile) return await work();
  if (folder) {
    const { streamCpuProfile } = await import("./internal/streamCpuProfile.ts");
    const summary = await streamCpuProfile(
      work, path.join(__dirname, "internal/collectCpuSamples.ts"),
      { folder, maps: sourceMaps(), roots: [root] },
    );
    print("cpu-profile", { workload: workload.name, ...summary });
    return;
  }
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
