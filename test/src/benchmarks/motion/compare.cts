import type {} from "node:child_process";

const assert: typeof import("node:assert/strict") = require(
  "node:assert/strict",
);
const { execFileSync, spawn }: typeof import("node:child_process") = require(
  "node:child_process",
);
const fs: typeof import("node:fs") = require("node:fs");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");
const { createInterface }: typeof import("node:readline") = require(
  "node:readline",
);
const { parseArgs }: typeof import("node:util") = require("node:util");

const plans = {
  humans: [["--actors", "1,10,100,300"]],
  office: [[]],
  "office-40": [[]],
  "selective-set-down": [[]],
  monkey: [[]],
  "staged-crowd": [
    [
      "--actors",
      "12,100,300",
      "--density",
      "sparse",
      "--representation",
      "all",
    ],
    [
      "--actors",
      "12,100,300",
      "--density",
      "dense",
      "--representation",
      "formation",
    ],
  ],
  formations: [["--actors", "12,100,300"]],
  "instanced-tracks": [["--actors", "12,100,300"]],
  "packed-display": [["--actors", "1,12,100,300"]],
  "strike-contacts": [["--actors", "2,8,100,300"]],
  "xpbd-settle": [["--actors", "12,48"]],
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
    "office-acceptance" | "office-refusal" | "gallery-jobs" | "unsupported";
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

interface IProfileSummaryEntry {
  workload: Workload;
  args: readonly string[];
  profile: Record<string, unknown>;
}

interface IOwnerCountSummaryEntry {
  workload: Workload;
  arm: ArmName;
  counts: Record<string, number>;
}

interface IComparisonSummaryRow {
  workload: Workload;
  label: string;
  parity: string;
  base: ITrialObservation | undefined;
  head: ITrialObservation | undefined;
}

interface ISummaryData {
  arms: readonly IArm[];
  rows: IComparisonSummaryRow[];
  profiles: IProfileSummaryEntry[];
  ownerCounts: IOwnerCountSummaryEntry[];
  notes: string[];
}

interface ITrial {
  arm: ArmName;
  revision: string;
  repeat: number;
  observed: IObservation[];
  profiles: Record<string, unknown>[];
  ownerCounts: Record<string, unknown>[];
  ok: boolean;
  officeBaselineRefusal: IObservation | undefined;
  baselineUnsupported: IObservation[];
}

type Row = Record<ArmName, ITrialObservation[]>;

interface IPairedTimes {
  repeat: number;
  stages: { stage: string; changes: Record<string, number> }[];
}

const defaultWorkloads = "formations,instanced-tracks,packed-display,strike-contacts,xpbd-settle,humans,office,office-40,selective-set-down,monkey,staged-crowd,wardrobe,dojo,vehicles";
const benchmark = path.join(__dirname, "run.cts");
const head = path.resolve(__dirname, "../../../..");

function record(fields: object): void {
  process.stdout.write(JSON.stringify(fields) + "\n");
}

function revision(cwd: string): string {
  return execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
    cwd, encoding: "utf8", windowsHide: true,
  }).trim();
}

async function run(
  arm: IArm,
  workload: Workload,
  args: readonly string[],
  seed: string,
  repeat: number,
): Promise<ITrial> {
  const trial = {
    arm: arm.name,
    revision: arm.revision,
    workload,
    args,
    seed,
    repeat,
  };
  record({ type: "start", ...trial });
  const child = spawn(
    process.execPath,
    [benchmark, "--workload", workload, "--seed", seed, ...args],
    {
      env: { ...process.env, AUTOMOVIE_BENCHMARK_SOURCE_ROOT: arm.cwd },
      stdio: ["ignore", "pipe", "inherit"],
      windowsHide: true,
    },
  );
  const exit = new Promise<IExitStatus>((resolve) => {
    child.once("error", (error) => resolve({ error: error.message }));
    child.once("close", (code, signal) => resolve({ code, signal }));
  });
  const observed: IObservation[] = [];
  const profiles: Record<string, unknown>[] = [];
  const ownerCounts: Record<string, unknown>[] = [];
  for await (const line of createInterface({
    input: child.stdout,
    crlfDelay: Infinity,
  })) {
    let result: unknown;
    try {
      result = JSON.parse(line);
    } catch {
      record({ type: "console", ...trial, line });
      continue;
    }
    record({ type: "observation", ...trial, result });
    if (isObservation(result)) observed.push(result);
    else {
      const obj = fields(result);
      if (obj?.stage === "cpu-profile") profiles.push(obj);
      else if (obj?.stage === "owner-counts") ownerCounts.push(obj);
    }
  }
  const status = await exit;
  record({ type: "exit", ...trial, ...status });
  const result = observed.find(({ stage }) => stage === "result");
  const acceptsOffice = workload !== "office" || args.includes("--owner-counts") ||
    observed.filter((item) => item.stage === "office-acceptance").length === 1 &&
    observed.some((item) => item.stage === "office-acceptance" && officeJob(item) &&
      item.inputHash === result?.inputHash && item.judgment === null && digest(item.outputHash) &&
      hasTiming(item.take) && hasTiming(item.verify));
  // A baseline that predates an action registered on the head refuses the
  // Office take with `missing-action`; `accepted` admits it only when the
  // paired head trial succeeds on the exact same `inputHash`.
  const officeBaselineRefusal = arm.name === "base" && workload === "office" &&
    status.code === 1 && result === undefined
    ? observed.find((item) => item.stage === "office-refusal" && officeJob(item) &&
      digest(item.inputHash) && item.kind === "missing-action" &&
      typeof item.action === "string" && item.action.length > 0)
    : undefined;
  const baselineUnsupported = arm.name === "base" && status.code === 0 &&
    observed.length > 0 && observed.every((item) => item.stage === "unsupported")
    ? observed
    : [];
  // The baseline may refuse a Gallery take the head accepts; it still reports
  // every take, and a refused take exits with 1.
  const galleryRefusal = arm.name === "base" && galleryWorkloads.includes(workload) &&
    status.code === 1 && observed.some((item) => item.stage === "result" && item.judgment !== null);
  return {
    arm: arm.name, revision: arm.revision, repeat, observed, profiles, ownerCounts,
    ok: (status.code === 0 || galleryRefusal) &&
      resultCoverage(workload, args, observed, arm.name) && acceptsOffice,
    officeBaselineRefusal,
    baselineUnsupported,
  };
}

function officeJob({ job }: IObservation): boolean {
  return job?.id === "office" && job.index === 0;
}

function digest(value: unknown): boolean {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function fields(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null
    ? value as Record<string, unknown>
    : undefined;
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
function galleryCoverage(
  results: readonly IObservation[],
  observed: readonly IObservation[],
  arm: ArmName,
): boolean {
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

function stagedCoverage(
  counts: readonly number[],
  args: readonly string[],
  results: readonly IObservation[],
  observed: readonly IObservation[],
): boolean {
  // The instanced drawing has no performance of its own to compile.
  const representations = args[args.indexOf("--representation") + 1] === "all"
    ? ["individual", "formation"]
    : ["formation"];
  const materialOption = args.indexOf("--group-material");
  const material = materialOption < 0 ? "canonical" : args[materialOption + 1];
  const formations = observed.filter(
    ({ stage }) => stage === "formation-witness",
  );
  const refusals = observed.filter(({ stage }) => stage === "contact-refusal");
  return results.length === counts.length * representations.length &&
    formations.length === counts.length && refusals.length === counts.length && counts.every((
      count,
    ) => {
      const grouped = results.find((row) => row.count === count && row.representation === "formation");
      return grouped !== undefined && formations.some((row) => row.count === count &&
        row.groupMaterial === material && row.inputHash === grouped.inputHash && digest(row.outputHash) &&
        positiveCount(row.instanceBuffers) && positiveCount(row.animatedTextureSources) &&
        hasTiming(row.build) && hasTiming(row.verify)) && refusals.some((
          row,
        ) => {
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

function resultCoverage(
  workload: Workload,
  args: readonly string[],
  observed: readonly IObservation[],
  arm: ArmName,
): boolean {
  const results = observed.filter(({ stage }) => stage === "result");
  if (galleryWorkloads.includes(workload))
    return galleryCoverage(results, observed, arm);
  if (
    !results.every(({ inputHash, outputHash }) => digest(inputHash) && digest(outputHash))
  )
    return false;
  if (!results.every((row) => hasTiming(row.fixture))) return false;
  if (workload === "instanced-tracks") {
    const counts = args[args.indexOf("--actors") + 1]!.split(",").map(Number);
    const cohorts = ["uniform", "heterogeneous"];
    return results.length === counts.length * cohorts.length && counts.every((
      count,
    ) =>
      cohorts.every((cohort) => results.some((row) =>
        row.count === count && row.representation === cohort &&
        hasTiming(row.build) && hasSample(row.sample) && hasTiming(row.verify) &&
        positiveCount(row.drawCalls) && row.cpuPartWrites === 0,
      )),
    );
  }
  if (workload === "packed-display") {
    const counts = args[args.indexOf("--actors") + 1]!.split(",").map(Number);
    const modes = ["full-f32", "body-f32"];
    return results.length === counts.length * modes.length && counts.every((
      count,
    ) =>
      modes.every((mode) => results.some((row) =>
        row.count === count && row.representation === mode &&
        hasTiming(row.firstPrepare) && hasTiming(row.build) && hasSample(row.sample) && hasTiming(row.verify) &&
        positiveCount(row.totalTextureBytes),
      )),
    );
  }
  if (workload === "strike-contacts") {
    const counts = args[args.indexOf("--actors") + 1]!.split(",").map(Number);
    const modes = ["sparse", "dense"];
    return results.length === counts.length * modes.length && counts.every((
      count,
    ) =>
      modes.every((mode) => results.some((row) =>
        row.count === count && row.representation === mode &&
        hasTiming(row.build) && hasTiming(row.firstPrepare) && hasTiming(row.repeatPrepare),
      )),
    );
  }
  if (workload === "xpbd-settle") {
    const counts = args[args.indexOf("--actors") + 1]!.split(",").map(Number);
    return results.length === counts.length && counts.every((count) => results.some((
      row,
    ) =>
      row.count === count && hasTiming(row.build) && hasTiming(row.settle) && hasTiming(row.wake) &&
      hasSample(row.sample) && hasTiming(row.verify)));
  }
  if (
    workload === "humans" ||
    workload === "formations" ||
    workload === "staged-crowd"
  ) {
    const counts = args[args.indexOf("--actors") + 1]!.split(",").map(Number);
    if (workload === "staged-crowd")
      return stagedCoverage(counts, args, results, observed);
    return results.length === counts.length && counts.every((count) => results.some((
      row,
    ) =>
      row.count === count && hasSample(row.sample) && hasTiming(row.verify)));
  }
  return results.length === 1;
}

function isObservation(value: unknown): value is IObservation {
  if (typeof value !== "object" || value === null || !("stage" in
    value))
    return false;
  return value.stage === "result" || value.stage === "formation-witness" || value.stage === "contact-refusal" ||
    value.stage === "office-acceptance" || value.stage === "office-refusal" || value.stage === "gallery-jobs" ||
    value.stage === "unsupported";
}

function accepted(
  workload: Workload,
  args: readonly string[],
  trials: readonly ITrial[],
  summary?: ISummaryData,
): boolean {
  return trials.every((trial) => {
    if (trial.ok) return true;
    if (trial.baselineUnsupported.length > 0 && trials.some((candidate) =>
      candidate.arm === "head" && candidate.repeat === trial.repeat && candidate.ok,
    )) {
      record({
        type: "baseline-unsupported", workload, args, repeat: trial.repeat,
        revision: trial.revision, reasons: trial.baselineUnsupported,
      });
      if (trial.repeat === 1)
        summary?.notes.push(`\`${workload}\`: baseline (\`${trial.revision.slice(0, 10)}\`) does not yet expose this API; head measurements recorded standalone.`);
      return true;
    }
    const refusal = trial.officeBaselineRefusal;
    if (refusal === undefined || !trials.some((candidate) =>
      candidate.arm === "head" && candidate.repeat === trial.repeat && candidate.ok &&
      candidate.observed.some((item) => item.stage === "result" && item.inputHash === refusal.inputHash),
    )) return false;
    record({
      type: "baseline-refusal", workload, args, repeat: trial.repeat,
      revision: trial.revision, result: refusal,
    });
    if (trial.repeat === 1)
      summary?.notes.push(`\`${workload}\`: baseline refused take with \`missing-action\` (${String(refusal.action ?? "")}); head accepted matching \`inputHash\`.`);
    return true;
  });
}

function rowKey(
  { stage, count, representation, groupMaterial, job }: IObservation,
): string {
  return JSON.stringify({ stage, count, representation, groupMaterial, job });
}

function compare(
  workload: Workload,
  args: readonly string[],
  trials: readonly ITrial[],
  summary?: ISummaryData,
): boolean {
  const rows = new Map<string, Row>();
  for (const { arm, repeat, observed } of trials)
    for (const result of observed) {
      if (result.stage === "gallery-jobs" || result.stage === "unsupported")
        continue;
      const key = rowKey(result);
      const row: Row = rows.get(key) ?? { base: [], head: [] };
      row[arm].push({ repeat, ...result });
      rows.set(key, row);
    }
  let passed = true;
  for (const [key, row] of rows) {
    const observation: ITrialObservation | undefined = row.base[0] ??
      row.head[0];
    if (observation === undefined) continue;
    const inputStatus = parity(row, "inputHash");
    const outputStatus = parity(row, "outputHash");
    const cueStatus = parity(row, "cueHash");
    const fidelityStatus = parity(row, "fidelityHash");
    const comparable = inputStatus === "equal" && outputStatus === "equal" &&
      [cueStatus, fidelityStatus].every((status) => status === "equal" || status === "unreported");
    const crowd = observation.count === 100 || observation.count === 300;
    const requiresParity = (
      (crowd &&
        (workload === "humans" ||
        workload === "formations" ||
        workload === "staged-crowd")) ||
      workload === "strike-contacts" ||
      workload === "xpbd-settle"
    ) && (observation.stage === "result" ||
      observation.stage === "formation-witness");
    const parityPassed = !requiresParity || comparable;
    passed = parityPassed && passed;
    record({
      type: "comparison",
      workload,
      args,
      row: JSON.parse(key),
      inputStatus,
      outputStatus,
      cueStatus,
      fidelityStatus,
      requiresParity,
      parityPassed,
      variants: row,
      deltas: comparable ? pairedTimes(row) : [],
    });
    if (summary !== undefined && observation.stage === "result") {
      const labelParts: string[] = [];
      if (observation.count !== undefined)
        labelParts.push(`n=${observation.count}`);
      if (observation.representation !== undefined)
        labelParts.push(observation.representation);
      if (observation.job !== undefined) labelParts.push(observation.job.label);
      summary.rows.push({
        workload,
        label: labelParts.length > 0 ? labelParts.join(" / ") : "default",
        parity: comparable ? "equal" : `${inputStatus}/${outputStatus}`,
        base: row.base[row.base.length - 1],
        head: row.head[row.head.length - 1],
      });
    }
  }
  return passed;
}

function parity(row: Row, key: Digest): Parity {
  const values = [...row.base, ...row.head].map((result) => result[key]);
  if (values.every((value) => value === undefined)) return "unreported";
  if (
    !row.base.length ||
    !row.head.length ||
    values.some((value) => value === undefined)
  )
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
      if (
        before === null || after === null || typeof before !== "object" || typeof after !== "object"
      )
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

function formatMs(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value)
    ? `${value.toFixed(2)} ms`
    : "-";
}

function wallMsOf(
  obs: ITrialObservation | undefined,
  stage: string,
): number | undefined {
  const obj = fields(obs?.[stage]);
  return typeof obj?.wallMs === "number" && Number.isFinite(obj.wallMs)
    ? obj.wallMs
    : undefined;
}

function formatDeltaMs(
  baseMs: number | undefined,
  headMs: number | undefined,
): string {
  if (headMs === undefined) return "-";
  if (baseMs === undefined) return `${headMs.toFixed(2)} ms`;
  const delta = headMs - baseMs;
  const pct = baseMs > 0 ? (delta / baseMs) * 100 : 0;
  const sign = delta >= 0 ? "+" : "";
  return `${baseMs.toFixed(2)} -> ${headMs.toFixed(2)} ms (${sign}${pct.toFixed(1)}%)`;
}

function writeSummaryFile(
  summaryFile: string,
  summary: ISummaryData,
  succeeded: boolean,
): void {
  const lines: string[] = [];
  const baseArm = summary.arms.find((arm) => arm.name === "base");
  const headArm = summary.arms.find((arm) => arm.name === "head");
  lines.push("## Motion Benchmark & Profiling Summary", "");
  lines.push(
    `- **Status**: ${succeeded ? "passed" : "failed (inspect logs/artifacts for failing workloads)"}`,
  );
  lines.push(
    `- **Base**: \`${baseArm?.revision.slice(0, 10) ?? "unknown"}\` vs **Head**: \`${headArm?.revision.slice(0, 10) ?? "unknown"}\``,
  );
  lines.push(
    `- **Runtime**: Node \`${process.version}\` (V8 \`${process.versions.v8}\`), \`${os.cpus()[0]?.model ?? "unknown"}\` (${os.availableParallelism()} threads)`,
  );
  lines.push("");

  if (summary.rows.length > 0) {
    lines.push("### Stage Timings & Crowd Metrics", "");
    lines.push(
      "| Workload | Case | Parity | Prepare / Build (wall) | Sample / Take (wall) | Sample p50 / p95 / p99 | Draw Calls / Writes / GPU Tex |",
    );
    lines.push("| --- | --- | --- | --- | --- | --- | --- |");
    for (const row of summary.rows) {
      const prepStage = row.head?.build !== undefined && row.workload !== "strike-contacts"
        ? "build"
        : row.head?.firstPrepare !== undefined
          ? "firstPrepare"
          : row.head?.compile !== undefined
            ? "compile"
            : "fixture";
      const sampleStage = row.head?.sample !== undefined
        ? "sample"
        : row.head?.repeatPrepare !== undefined
          ? "repeatPrepare"
          : "take";
      const prepStr = formatDeltaMs(
        wallMsOf(row.base, prepStage),
        wallMsOf(row.head, prepStage),
      );
      const sampleStr = formatDeltaMs(
        wallMsOf(row.base, sampleStage),
        wallMsOf(row.head, sampleStage),
      );
      const headSample = fields(row.head?.sample);
      const pctStr = headSample !== undefined
        ? `${formatMs(headSample.p50Ms)} / ${formatMs(headSample.p95Ms)} / ${formatMs(headSample.p99Ms)}`
        : "-";
      const gpuParts: string[] = [];
      if (typeof row.head?.drawCalls === "number")
        gpuParts.push(`${row.head.drawCalls} dc`);
      if (typeof row.head?.cpuPartWrites === "number")
        gpuParts.push(`${row.head.cpuPartWrites} cpuW`);
      if (typeof row.head?.totalTextureBytes === "number") {
        const mb = (row.head.totalTextureBytes / (1024 * 1024)).toFixed(2);
        const bps = typeof row.head.bytesPerActorSecond === "number"
          ? ` (${Math.round(row.head.bytesPerActorSecond)} B/a·s)`
          : "";
        gpuParts.push(`${mb} MiB${bps}`);
      }
      const gpuStr = gpuParts.length > 0 ? gpuParts.join(", ") : "-";
      lines.push(
        `| \`${row.workload}\` | ${row.label} | ${row.parity} | ${prepStr} | ${sampleStr} | ${pctStr} | ${gpuStr} |`,
      );
    }
    lines.push("");
  }

  if (summary.notes.length > 0) {
    lines.push("### Baseline Compatibility Notes", "");
    for (const note of summary.notes) lines.push(`- ${note}`);
    lines.push("");
  }

  if (summary.ownerCounts.length > 0) {
    lines.push("### Owner Work Counts", "");
    lines.push("| Workload | Arm | Counts |");
    lines.push("| --- | --- | --- |");
    for (const entry of summary.ownerCounts) {
      const formatted = Object.entries(entry.counts)
        .map(([k, v]) => `\`${k}=${v}\``)
        .join(", ");
      lines.push(
        `| \`${entry.workload}\` | ${entry.arm} | ${formatted || "-"} |`,
      );
    }
    lines.push("");
  }

  if (summary.profiles.length > 0) {
    lines.push("### V8 CPU Profile Hotspots (Head)", "");
    for (const entry of summary.profiles) {
      const p = entry.profile;
      const argLabel = entry.args.length > 0
        ? ` (${entry.args.join(" ")})`
        : "";
      lines.push(`#### \`${entry.workload}\`${argLabel}`);
      lines.push(
        `- Wall: ${formatMs(p.wallMs)}, CPU: ${formatMs(p.cpuMs)}, GC: ${String(p.gcPct ?? 0)}%, Idle: ${String(p.idlePct ?? 0)}%, Samples: ${String(p.activeSamples ?? 0)}/${String(p.totalSamples ?? 0)}`,
      );
      const byPackage = fields(p.byPackage);
      if (byPackage !== undefined) {
        const pkgLine = Object.entries(byPackage)
          .slice(0, 6)
          .map(([bucket, stats]) => {
            const s = fields(stats);
            return `\`${bucket}\`: ${String(s?.pct ?? 0)}% (${formatMs(s?.selfMs)})`;
          })
          .join(", ");
        if (pkgLine.length > 0) lines.push(`- Packages: ${pkgLine}`);
      }
      const hot = Array.isArray(p.hotFunctions)
        ? p.hotFunctions.slice(0, 10)
        : [];
      if (hot.length > 0) {
        lines.push("", "| Self % | Self ms | Function | Location |");
        lines.push("| --- | --- | --- | --- |");
        for (const item of hot) {
          const spot = fields(item);
          if (spot === undefined) continue;
          const loc = spot.line
            ? `${String(spot.file)}:${String(spot.line)}`
            : String(spot.file);
          lines.push(
            `| ${String(spot.selfPct ?? 0)}% | ${formatMs(spot.selfMs)} | \`${String(spot.name ?? "")}\` | \`${loc}\` |`,
          );
        }
      }
      lines.push("");
    }
  }

  fs.appendFileSync(summaryFile, lines.join("\n") + "\n", "utf8");
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      base: { type: "string" },
      workload: { type: "string" },
      workloads: { type: "string" },
      seed: { type: "string", default: "307" },
      repeat: { type: "string", default: "2" },
      "owner-counts": { type: "boolean", default: false },
      profile: { type: "boolean", default: false },
      "summary-file": { type: "string" },
    },
  });
  assert.ok(
    values.base,
    "Specify the installed checkout of the baseline with --base",
  );
  const base = path.resolve(values.base);
  assert.notEqual(base, head, "Benchmark arms need distinct checkouts");
  const rawWorkloads: string = values.workloads ??
    values.workload ??
    defaultWorkloads;
  const workloads: Workload[] = rawWorkloads
    .split(",")
    .map((workload: string): string => workload.trim())
    .filter((workload: string): boolean => workload.length > 0)
    .map((workload: string): Workload => {
      assert.ok(Object.hasOwn(plans, workload), `Unknown comparison workload ${workload}`);
      return workload as Workload;
    });
  assert.ok(workloads.length > 0, "Specify at least one comparison workload");
  const count = Number(values.repeat);
  assert.ok(
    Number.isInteger(count) && count > 0,
    "Expected a positive repeat count",
  );
  const arms: IArm[] = [
    { name: "base", cwd: base, revision: revision(base) },
    { name: "head", cwd: head, revision: revision(head) },
  ];
  const summary: ISummaryData = {
    arms,
    rows: [],
    profiles: [],
    ownerCounts: [],
    notes: [],
  };
  record({
    type: "environment",
    arms,
    node: process.version,
    v8: process.versions.v8,
    platform: os.platform(),
    osRelease: os.release(),
    arch: os.arch(),
    cpu: os.cpus()[0]?.model,
    parallelism: os.availableParallelism(),
    githubRun: process.env.GITHUB_RUN_ID,
    githubAttempt: process.env.GITHUB_RUN_ATTEMPT,
  });
  let succeeded = true;
  try {
    for (const workload of workloads)
      for (const args of plans[workload]) {
        const trials: ITrial[] = [];
        for (let repeat = 1; repeat <= count; ++repeat) {
          const order = repeat % 2 === 1 ? arms : [...arms].reverse();
          for (const arm of order)
            trials.push(await run(arm, workload, args, values.seed, repeat));
        }
        const parityPassed = compare(workload, args, trials, summary);
        succeeded =
          accepted(workload, args, trials, summary) && parityPassed && succeeded;
        const headSucceeded = trials.some(
          (trial) => trial.arm === "head" && trial.ok,
        );
        if (
          values["owner-counts"] &&
          ["office", "office-40", "selective-set-down", "monkey"].includes(workload)
        ) {
          const diagnosticArgs = [...args, "--owner-counts"];
          const diagnostics: ITrial[] = [];
          for (const arm of arms)
            diagnostics.push(await run(arm, workload, diagnosticArgs, values.seed, 0));
          for (const diag of diagnostics) {
            const report = diag.ownerCounts[0];
            const counts = fields(
              report?.counts,
            ) as Record<string, number> | undefined;
            if (counts !== undefined)
              summary.ownerCounts.push({ workload, arm: diag.arm, counts });
          }
          succeeded =
            accepted(workload, diagnosticArgs, diagnostics, summary) && succeeded;
        }
        if (values.profile && headSucceeded) {
          const profileArgs = [...args, "--profile"];
          const profiled = await run(
            arms[1]!,
            workload,
            profileArgs,
            values.seed,
            0,
          );
          for (const profile of profiled.profiles)
            summary.profiles.push({ workload, args, profile });
        }
      }
  } finally {
    if (
      values["summary-file"] !== undefined &&
      values["summary-file"].length > 0
    )
      writeSummaryFile(values["summary-file"], summary, succeeded);
  }
  record({ type: "complete", succeeded });
  if (!succeeded) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
