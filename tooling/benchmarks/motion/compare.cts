const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { execFileSync, spawn }: typeof import("node:child_process") = require("node:child_process");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");
const { createInterface }: typeof import("node:readline") = require("node:readline");
const { parseArgs }: typeof import("node:util") = require("node:util");

const plans = {
  humans: [["--actors", "1,10,100,300"]],
  office: [[]],
  "office-40": [[]],
  "selective-set-down": [[]],
  monkey: [[]],
  "staged-crowd": [
    ["--actors", "100,300", "--density", "sparse", "--representation", "both"],
    ["--actors", "100,300", "--density", "dense", "--representation", "instanced"],
  ],
  formations: [["--actors", "100,300"]],
  contact: [[]],
  wardrobe: [[]],
  dojo: [[]],
  vehicles: [[]],
};
const galleryWorkloads: readonly string[] = ["wardrobe", "dojo", "vehicles"];
type Workload = keyof typeof plans;
type ArmName = "base" | "head";
type Digest = "inputHash" | "outputHash" | "cueHash" | "fidelityHash";
type Parity = "unreported" | "incomplete" | "equal" | "different";

interface IArm {
  name: ArmName;
  cwd: string;
  revision: string;
}

interface IExitStatus {
  code?: number | null;
  signal?: NodeJS.Signals | null;
  error?: string;
}

interface IObservation {
  [key: string]: unknown;
  stage: "result" | "formation-witness" | "contact-refusal" |
    "office-acceptance" | "office-refusal" | "gallery-jobs";
  count?: number;
  representation?: string;
  groupMaterial?: string;
  job?: { id: string; index: number; label: string };
  inputHash?: string;
  outputHash?: string;
  cueHash?: string;
  fidelityHash?: string;
}

interface ITrialObservation extends IObservation {
  repeat: number;
}

interface ITrial {
  arm: ArmName;
  repeat: number;
  observed: IObservation[];
  ok: boolean;
  officeBaselineRefusal: IObservation | undefined;
}

type Row = Record<ArmName, ITrialObservation[]>;

interface IPairedTimes {
  repeat: number;
  stages: { stage: string; changes: Record<string, number> }[];
}

const defaultWorkloads = "humans,office,office-40,selective-set-down,monkey,staged-crowd,dojo,vehicles";
const benchmark = path.join(__dirname, "run.cts");
const head = path.resolve(__dirname, "../../..");

// The 0.5.0 release contains the Office take and does not register its first
// missing action. There is no completed baseline performance for this input.
const officeRelease = {
  revision: "a35966edab9d59618ed28b94f7141858bd259398",
  inputHash: "514ca7484dc5214fc28191ffee47bd6777ebf8b929621956f7329525e9af5e1d",
  action: "rubEyes",
};

function record(fields: object): void {
  process.stdout.write(JSON.stringify(fields) + "\n");
}

function revision(cwd: string): string {
  return execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
    cwd, encoding: "utf8", windowsHide: true,
  }).trim();
}

async function run(arm: IArm, workload: Workload, args: readonly string[], seed: string, repeat: number): Promise<ITrial> {
  const trial = { arm: arm.name, revision: arm.revision, workload, args, seed, repeat };
  record({ type: "start", ...trial });
  const child = spawn(process.execPath, [benchmark, "--workload", workload, "--seed", seed, ...args], {
    env: { ...process.env, AUTOMOVIE_BENCHMARK_SOURCE_ROOT: arm.cwd },
    stdio: ["ignore", "pipe", "inherit"],
    windowsHide: true,
  });
  const exit = new Promise<IExitStatus>((resolve) => {
    child.once("error", (error) => resolve({ error: error.message }));
    child.once("close", (code, signal) => resolve({ code, signal }));
  });
  const observed: IObservation[] = [];
  for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
    let result: unknown;
    try {
      result = JSON.parse(line);
    } catch {
      record({ type: "console", ...trial, line });
      continue;
    }
    record({ type: "observation", ...trial, result });
    if (isObservation(result)) observed.push(result);
  }
  const status = await exit;
  record({ type: "exit", ...trial, ...status });
  const result = observed.find(({ stage }) => stage === "result");
  const acceptsOffice = workload !== "office" || args.includes("--owner-counts") ||
    observed.filter((item) => item.stage === "office-acceptance").length === 1 &&
    observed.some((item) => item.stage === "office-acceptance" && officeJob(item) &&
      item.inputHash === result?.inputHash && item.judgment === null && digest(item.outputHash) &&
      hasTiming(item.take) && hasTiming(item.verify));
  const officeBaselineRefusal = arm.name === "base" && workload === "office" &&
    arm.revision === officeRelease.revision && status.code === 1 && result === undefined
    ? observed.find((item) => item.stage === "office-refusal" && officeJob(item) &&
      item.inputHash === officeRelease.inputHash && item.kind === "missing-action" &&
      item.action === officeRelease.action)
    : undefined;
  // The baseline may refuse a Gallery take the head accepts; it still reports
  // every take, and a refused take exits with 1.
  const galleryRefusal = arm.name === "base" && galleryWorkloads.includes(workload) &&
    status.code === 1 && observed.some((item) => item.stage === "result" && item.judgment !== null);
  return {
    arm: arm.name, repeat, observed,
    ok: (status.code === 0 || galleryRefusal) &&
      resultCoverage(workload, args, observed, arm.name) && acceptsOffice,
    officeBaselineRefusal,
  };
}

function officeJob({ job }: IObservation): boolean {
  return job?.id === "office" && job.index === 0;
}

function digest(value: unknown): boolean {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function fields(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : undefined;
}

function duration(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function positiveCount(value: unknown): boolean {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function hasTiming(value: unknown): boolean {
  const timing = fields(value);
  return duration(timing?.wallMs) && duration(timing?.cpuMs);
}

function hasSample(value: unknown): boolean {
  const sample = fields(value);
  return hasTiming(sample) && positiveCount(sample?.frames) &&
    [sample?.p50Ms, sample?.p95Ms, sample?.p99Ms].every(duration);
}

// Every listed take reports once. An accepted take reports its baked output;
// only the baseline may report a refusal instead.
function galleryCoverage(results: readonly IObservation[], observed: readonly IObservation[], arm: ArmName): boolean {
  const manifests = observed.filter(({ stage }) => stage === "gallery-jobs");
  const jobs: unknown = manifests[0]?.jobs;
  return manifests.length === 1 && Array.isArray(jobs) && jobs.length > 0 &&
    results.length === jobs.length && jobs.every((entry: unknown) => {
      const job = fields(entry);
      return typeof job?.id === "string" && typeof job.index === "number" && typeof job.label === "string" &&
        results.some((row) => row.job?.id === job.id && row.job?.index === job.index &&
          row.job?.label === job.label && digest(row.inputHash) && hasTiming(row.take) && hasTiming(row.verify) &&
          (row.judgment === null ? digest(row.outputHash) : arm === "base"));
    });
}

function stagedCoverage(counts: readonly number[], args: readonly string[], results: readonly IObservation[], observed: readonly IObservation[]): boolean {
  const representations = args[args.indexOf("--representation") + 1] === "both"
    ? ["individual", "instanced"] : ["instanced"];
  const materialOption = args.indexOf("--group-material");
  const material = materialOption < 0 ? "canonical" : args[materialOption + 1];
  const formations = observed.filter(({ stage }) => stage === "formation-witness");
  const refusals = observed.filter(({ stage }) => stage === "contact-refusal");
  return results.length === counts.length * representations.length &&
    formations.length === counts.length && refusals.length === counts.length && counts.every((count) => {
      const instanced = results.find((row) => row.count === count && row.representation === "instanced");
      return instanced !== undefined && formations.some((row) => row.count === count &&
        row.groupMaterial === material && row.inputHash === instanced.inputHash && digest(row.outputHash) &&
        positiveCount(row.instanceBuffers) && positiveCount(row.animatedTextureSources) &&
        hasTiming(row.build) && hasTiming(row.verify)) && refusals.some((row) => {
        const witness = fields(row.witness);
        const first = fields(witness?.first);
        const second = fields(witness?.second);
        return row.count === count && row.groupMaterial === material && hasTiming(row.timing) &&
          witness?.time === 4.5 && first?.subject === "contact-0-0" && first.bone === "hips" &&
          second?.subject === "contact-0-2" && second.bone === "hips";
      }) && representations.every((representation) => results.some((row) => row.count === count &&
        row.representation === representation && row.groupMaterial === material && digest(row.cueHash) &&
        [row.fixture, row.firstPrepare, row.bind, row.verify].every(hasTiming) && hasSample(row.sample)));
    });
}

function resultCoverage(workload: Workload, args: readonly string[], observed: readonly IObservation[], arm: ArmName): boolean {
  const results = observed.filter(({ stage }) => stage === "result");
  if (galleryWorkloads.includes(workload)) return galleryCoverage(results, observed, arm);
  if (!results.every(({ inputHash, outputHash }) => digest(inputHash) && digest(outputHash))) return false;
  if (!results.every((row) => hasTiming(row.fixture))) return false;
  if (workload === "humans" || workload === "formations" || workload === "staged-crowd") {
    const counts = args[args.indexOf("--actors") + 1]!.split(",").map(Number);
    if (workload === "staged-crowd") return stagedCoverage(counts, args, results, observed);
    return results.length === counts.length && counts.every((count) => results.some((row) =>
      row.count === count && hasSample(row.sample) && hasTiming(row.verify)));
  }
  return results.length === 1;
}

function isObservation(value: unknown): value is IObservation {
  if (typeof value !== "object" || value === null || !("stage" in value)) return false;
  return value.stage === "result" || value.stage === "formation-witness" || value.stage === "contact-refusal" ||
    value.stage === "office-acceptance" || value.stage === "office-refusal" || value.stage === "gallery-jobs";
}

function accepted(workload: Workload, args: readonly string[], trials: readonly ITrial[]): boolean {
  return trials.every((trial) => {
    if (trial.ok) return true;
    const refusal = trial.officeBaselineRefusal;
    if (refusal === undefined || !trials.some((candidate) =>
      candidate.arm === "head" && candidate.repeat === trial.repeat && candidate.ok &&
      candidate.observed.some((item) => item.stage === "result" && item.inputHash === refusal.inputHash),
    )) return false;
    record({
      type: "baseline-refusal", workload, args, repeat: trial.repeat,
      revision: officeRelease.revision, result: refusal,
    });
    return true;
  });
}

function rowKey({ stage, count, representation, groupMaterial, job }: IObservation): string {
  return JSON.stringify({ stage, count, representation, groupMaterial, job });
}

function compare(workload: Workload, args: readonly string[], trials: readonly ITrial[]): boolean {
  const rows = new Map<string, Row>();
  for (const { arm, repeat, observed } of trials)
    for (const result of observed) {
      if (result.stage === "gallery-jobs") continue;
      const key = rowKey(result);
      const row: Row = rows.get(key) ?? { base: [], head: [] };
      row[arm].push({ repeat, ...result });
      rows.set(key, row);
    }
  let passed = true;
  for (const [key, row] of rows) {
    const observation = row.base[0] ?? row.head[0]!;
    const inputStatus = parity(row, "inputHash");
    const outputStatus = parity(row, "outputHash");
    const cueStatus = parity(row, "cueHash");
    const fidelityStatus = parity(row, "fidelityHash");
    const comparable = inputStatus === "equal" && outputStatus === "equal" &&
      [cueStatus, fidelityStatus].every((status) => status === "equal" || status === "unreported");
    const crowd = observation.count === 100 || observation.count === 300;
    const requiresParity = crowd && (workload === "humans" || workload === "formations" || workload === "staged-crowd") &&
      (observation.stage === "result" || observation.stage === "formation-witness");
    const parityPassed = !requiresParity || comparable;
    passed = parityPassed && passed;
    record({
      type: "comparison", workload, args, row: JSON.parse(key),
      inputStatus, outputStatus, cueStatus, fidelityStatus, requiresParity, parityPassed,
      variants: row,
      deltas: comparable ? pairedTimes(row) : [],
    });
  }
  return passed;
}

function parity(row: Row, key: Digest): Parity {
  const values = [...row.base, ...row.head].map((result) => result[key]);
  if (values.every((value) => value === undefined)) return "unreported";
  if (!row.base.length || !row.head.length || values.some((value) => value === undefined))
    return "incomplete";
  return new Set(values).size === 1 ? "equal" : "different";
}

function pairedTimes({ base, head }: Row): IPairedTimes[] {
  const metrics = ["wallMs", "cpuMs", "p50Ms", "p95Ms", "p99Ms"];
  return base.flatMap((previous) => {
    const current = head.find(({ repeat }) => repeat === previous.repeat);
    if (current === undefined) return [];
    const stages = [];
    for (const [stage, before] of Object.entries(previous)) {
      const after = current[stage];
      if (before === null || after === null || typeof before !== "object" || typeof after !== "object")
        continue;
      const changes: Record<string, number> = {};
      for (const metric of metrics) {
        const prior: unknown = (before as Record<string, unknown>)[metric];
        const next: unknown = (after as Record<string, unknown>)[metric];
        if (typeof prior === "number" && typeof next === "number" &&
            Number.isFinite(prior) && Number.isFinite(next)) changes[metric] = next - prior;
      }
      if (Object.keys(changes).length) stages.push({ stage, changes });
    }
    return stages.length > 0 ? [{ repeat: previous.repeat, stages }] : [];
  });
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: {
    base: { type: "string" },
    workloads: { type: "string", default: defaultWorkloads },
    seed: { type: "string", default: "307" },
    repeat: { type: "string", default: "2" },
    "owner-counts": { type: "boolean", default: false },
  } });
  assert.ok(values.base, "Specify the installed checkout of the baseline with --base");
  const base = path.resolve(values.base);
  assert.notEqual(base, head, "Benchmark arms need distinct checkouts");
  const workloads = values.workloads.split(",").map((workload): Workload => {
    assert.ok(Object.hasOwn(plans, workload), `Unknown comparison workload ${workload}`);
    return workload as Workload;
  });
  const count = Number(values.repeat);
  assert.ok(Number.isInteger(count) && count > 0, "Expected a positive repeat count");
  const arms: IArm[] = [
    { name: "base", cwd: base, revision: revision(base) },
    { name: "head", cwd: head, revision: revision(head) },
  ];
  record({
    type: "environment", arms, node: process.version, v8: process.versions.v8,
    platform: os.platform(), osRelease: os.release(), arch: os.arch(),
    cpu: os.cpus()[0]?.model, parallelism: os.availableParallelism(),
    githubRun: process.env.GITHUB_RUN_ID, githubAttempt: process.env.GITHUB_RUN_ATTEMPT,
  });
  let succeeded = true;
  for (const workload of workloads)
    for (const args of plans[workload]) {
      const trials = [];
      for (let repeat = 1; repeat <= count; ++repeat) {
        const order = repeat % 2 === 1 ? arms : [...arms].reverse();
        for (const arm of order)
          trials.push(await run(arm, workload, args, values.seed, repeat));
      }
      const parityPassed = compare(workload, args, trials);
      succeeded = accepted(workload, args, trials) && parityPassed && succeeded;
      if (values["owner-counts"] && ["office", "office-40", "selective-set-down", "monkey"].includes(workload)) {
        const diagnosticArgs = [...args, "--owner-counts"];
        const diagnostics = [];
        for (const arm of arms)
          diagnostics.push(await run(arm, workload, diagnosticArgs, values.seed, 0));
        succeeded = accepted(workload, diagnosticArgs, diagnostics) && succeeded;
      }
    }
  record({ type: "complete", succeeded });
  if (!succeeded) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

export type { IObservation };
