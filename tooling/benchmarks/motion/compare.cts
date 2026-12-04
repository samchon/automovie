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
};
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
  stage: "result" | "formation-witness" | "contact-refusal";
  count?: number;
  representation?: string;
  groupMaterial?: string;
  job?: object;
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
}

type Row = Record<ArmName, ITrialObservation[]>;

interface IPairedTimes {
  repeat: number;
  stages: { stage: string; changes: Record<string, number> }[];
}

const defaultWorkloads = "humans,office,office-40,selective-set-down,monkey,staged-crowd";
const benchmark = path.join(__dirname, "run.cts");
const head = path.resolve(__dirname, "../../..");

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
  return { arm: arm.name, repeat, observed, ok: status.code === 0 && observed.some(({ stage }) => stage === "result") };
}

function isObservation(value: unknown): value is IObservation {
  if (typeof value !== "object" || value === null || !("stage" in value)) return false;
  return value.stage === "result" || value.stage === "formation-witness" || value.stage === "contact-refusal";
}

function rowKey({ stage, count, representation, groupMaterial, job }: IObservation): string {
  return JSON.stringify({ stage, count, representation, groupMaterial, job });
}

function compare(workload: Workload, args: readonly string[], trials: readonly ITrial[]): void {
  const rows = new Map<string, Row>();
  for (const { arm, repeat, observed } of trials)
    for (const result of observed) {
      const key = rowKey(result);
      const row: Row = rows.get(key) ?? { base: [], head: [] };
      row[arm].push({ repeat, ...result });
      rows.set(key, row);
    }
  for (const [key, row] of rows) {
    const inputStatus = parity(row, "inputHash");
    const outputStatus = parity(row, "outputHash");
    const cueStatus = parity(row, "cueHash");
    const fidelityStatus = parity(row, "fidelityHash");
    // A timing comparison needs the same workload input. Exact output
    // differences remain visible even when each arm meets its assertions.
    record({
      type: "comparison", workload, args, row: JSON.parse(key),
      inputStatus, outputStatus, cueStatus, fidelityStatus,
      variants: row,
      deltas: inputStatus === "equal" && outputStatus === "equal" &&
        [cueStatus, fidelityStatus].every((status) => status === "equal" || status === "unreported")
        ? pairedTimes(row) : [],
    });
  }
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
    return [{ repeat: previous.repeat, stages }];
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
      compare(workload, args, trials);
      succeeded &&= trials.every(({ ok }) => ok);
      if (values["owner-counts"] && ["office", "office-40", "selective-set-down", "monkey"].includes(workload))
        for (const arm of arms) {
          const diagnostic = await run(arm, workload, [...args, "--owner-counts"], values.seed, 0);
          succeeded &&= diagnostic.ok;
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
