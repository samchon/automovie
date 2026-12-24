import type { IMotionRow } from "./IMotionRow.ts";
import type { IMotionWorkload } from "./IMotionWorkload.ts";
import type { compareRows } from "./internal/compareRows.ts";
import type { summarizeCpuProfile } from "./internal/summarizeCpuProfile.ts";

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

type VersionName = "base" | "head";

interface IVersion {
  readonly name: VersionName;
  readonly cwd: string;
  readonly revision: string;
}

/** What one process of the runner printed. */
interface ITrial {
  readonly version: VersionName;
  readonly repeat: number;
  readonly rows: readonly IMotionRow[];
  readonly counts: Readonly<Record<string, number>> | undefined;
  readonly profile: summarizeCpuProfile.ISummary | undefined;

  /** What stopped the process or one of its inputs. */
  readonly errors: readonly string[];
}

/** One case of a workload with its rows from every trial. */
interface ICase {
  readonly workload: string;
  readonly label: string;
  readonly base: IMotionRow[];
  readonly head: IMotionRow[];
}

interface ICompared extends ICase {
  readonly verdict: compareRows.IVerdict;
}

interface ISummary {
  readonly versions: readonly IVersion[];
  readonly cases: ICompared[];
  readonly errors: string[];
  readonly counts: { workload: string; version: VersionName; counts: Readonly<Record<string, number>> }[];
  readonly profiles: { workload: string; profile: summarizeCpuProfile.ISummary }[];
}

// Measure the motion workloads of this checkout over an older one:
//   node test/src/benchmarks/motion/compare.cts --base <checkout> [--workload a,b] [--input name=v1,v2]
// Both versions run the workloads of this checkout, in turn, `--repeat` times.
// `--counts` and `--profile` run once more, apart from the timed trials.
const runner: string = path.join(__dirname, "run.cts");
const head: string = path.resolve(__dirname, "../../../..");

function record(fields: object): void {
  process.stdout.write(JSON.stringify(fields) + "\n");
}

function revision(cwd: string): string {
  return execFileSync("git", ["rev-parse", "--verify", "HEAD"], { cwd, encoding: "utf8", windowsHide: true }).trim();
}

/** Run one workload in one version, in a process of its own. */
async function runTrial(
  version: IVersion,
  workload: string,
  options: readonly string[],
  repeat: number,
): Promise<ITrial> {
  const trial = {
    version: version.name,
    revision: version.revision,
    workload,
    options,
    repeat,
  };
  record({ type: "start", ...trial });
  const child = spawn(
    process.execPath,
    [runner, "--workload", workload, ...options],
    {
      env: { ...process.env, AUTOMOVIE_BENCHMARK_SOURCE_ROOT: version.cwd },
      stdio: ["ignore", "pipe", "inherit"],
      windowsHide: true,
    },
  );
  const exit: Promise<string | undefined> = new Promise((resolve) => {
    child.once("error", (error: Error) => resolve(error.message));
    child.once("close", (code: number | null, signal: NodeJS.Signals | null) =>
      resolve(
        signal !== null
          ? `stopped by ${signal}`
          : code === 0
            ? undefined
            : `exit code ${code}`,
      ),
    );
  });
  const rows: IMotionRow[] = [];
  const errors: string[] = [];
  let counts: ITrial["counts"];
  let profile: ITrial["profile"];
  for await (
    const line of
    createInterface({
      input: child.stdout,
      crlfDelay: Infinity,
    })
  ) {
    let printed: { stage?: string; [field: string]: unknown };
    try {
      printed = JSON.parse(line);
    } catch {
      record({ type: "console", ...trial, line });
      continue;
    }
    record({ type: "observation", ...trial, result: printed });
    const { stage, ...fields } = printed;
    if (stage === "row") rows.push(fields as unknown as IMotionRow);
    if (stage === "error") errors.push(String(fields.message));
    if (stage === "work-counts") counts = fields.counts as ITrial["counts"];
    if (stage === "cpu-profile")
      profile = fields as unknown as summarizeCpuProfile.ISummary;
  }
  const status: string | undefined = await exit;
  record({ type: "exit", ...trial, status: status ?? "done" });
  // A row that was not measured also ends the process with 1, and its own case judges it.
  const explained: boolean = errors.length !== 0 ||
    status === "exit code 1" && rows.some(({ outcome }: IMotionRow): boolean => outcome !== "measured");
  if (status !== undefined && !explained) errors.push(status);
  return { version: version.name, repeat, rows, counts, profile, errors };
}

/** Gather the rows of one case over every trial. */
function groupCases(workload: string, trials: readonly ITrial[]): ICase[] {
  const cases: Map<string, ICase> = new Map();
  for (const { version, rows } of trials)
    for (const row of rows) {
      const label: string = [...Object.values(row.input), ...row.case === undefined ? [] : [row.case]].join(
        " / ",
      );
      const key: string = JSON.stringify([row.input, row.case]);
      const found: ICase = cases.get(key) ??
        { workload, label, base: [], head: [] };
      found[version].push(row);
      cases.set(key, found);
    }
  return [...cases.values()];
}

/** Every number of a row by its path, such as `sample.p95Ms`. */
function numbersOf(row: IMotionRow): Map<string, number> {
  const numbers: Map<string, number> = new Map();
  for (const [name, value] of Object.entries(row))
    if (typeof value === "number") numbers.set(name, value);
    else if (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value) &&
      name !== "input"
    )
      for (const [inner, number] of Object.entries(value))
        if (typeof number === "number") numbers.set(`${name}.${inner}`, number);
  return numbers;
}

/** The median of each number over a version's trials. */
function medians(rows: readonly IMotionRow[]): Map<string, number> {
  const all: Map<string, number[]> = new Map();
  for (const row of rows)
    for (const [name, value] of numbersOf(row))
      all.set(name, [...all.get(name) ?? [], value]);
  return new Map(
    [...all].map(([name, values]: [string, number[]]): [string, number] => {
      const sorted: number[] = values.sort(
        (a: number, b: number): number => a - b,
      );
      const middle: number = (sorted.length - 1) / 2;
      return [
        name,
        (sorted[Math.floor(middle)]! + sorted[Math.ceil(middle)]!) / 2,
      ];
    }),
  );
}

function show(value: number | undefined): string {
  if (value === undefined) return "-";
  return Number.isInteger(value) ? String(value) : value.toPrecision(4);
}

function writeSummary(
  file: string,
  summary: ISummary,
  succeeded: boolean,
): void {
  const { versions, cases, errors, counts, profiles } = summary;
  const [base, latest] = versions;
  const lines: string[] = [
    "## Motion benchmark",
    "",
    `- **Status**: ${succeeded ? "passed" : "failed"}`,
    `- **Base**: \`${base!.revision.slice(0, 10)}\`, **head**: \`${latest!.revision.slice(0, 10)}\``,
    `- **Runtime**: Node \`${process.version}\`, V8 \`${process.versions.v8}\`, \`${os.cpus()[0]?.model}\`, ${os.availableParallelism()} threads`,
    "",
  ];
  if (errors.length !== 0)
    lines.push("### Errors", "", ...errors.map((
    error: string,
  ): string => `- ${error}`), "");
  for (const { workload, label, verdict, base: former, head: latter } of cases) {
    lines.push(
      `### \`${workload}\` ${label}: ${verdict.status}`,
      "",
      ...verdict.faults.map((fault: string): string => `- ${fault}`),
    );
    if (verdict.faults.length !== 0) lines.push("");
    const before: Map<string, number> = medians(former);
    const after: Map<string, number> = medians(latter);
    lines.push(
      "| Number | Base | Head | Change |",
      "| --- | --- | --- | --- |",
    );
    for (const name of new Set([...before.keys(), ...after.keys()])) {
      const from: number | undefined = before.get(name);
      const to: number | undefined = after.get(name);
      // Two versions are compared only when they gave the same result.
      const change: string = verdict.status === "equal" && from !== undefined && to !== undefined && from > 0
        ? `${((to / from - 1) * 100).toFixed(1)}%`
        : "-";
      lines.push(`| ${name} | ${show(from)} | ${show(to)} | ${change} |`);
    }
    lines.push("");
  }
  if (counts.length !== 0) {
    lines.push(
      "### Work of the engine",
      "",
      "| Workload | Version | Work | Amount |",
      "| --- | --- | --- | --- |",
    );
    for (const { workload, version, counts: amounts } of counts)
      for (const [name, amount] of Object.entries(amounts))
        lines.push(`| \`${workload}\` | ${version} | ${name} | ${amount} |`);
    lines.push("");
  }
  for (const { workload, profile } of profiles) {
    lines.push(
      `### Processor profile of \`${workload}\` (head)`,
      "",
      "| Member | Self ms |",
      "| --- | --- |",
    );
    for (const [member, ms] of Object.entries(profile.members))
      lines.push(`| ${member} | ${show(ms)} |`);
    lines.push("", "| Function | Place | Self ms |", "| --- | --- | --- |");
    for (const { name, file: source, line, selfMs } of profile.functions)
      lines.push(`| \`${name}\` | ${source === "" ? "-" : `\`${source}:${line}\``} | ${show(selfMs)} |`);
    lines.push("");
  }
  fs.appendFileSync(file, lines.join("\n") + "\n", "utf8");
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      base: { type: "string" },
      workload: { type: "string" },
      input: { type: "string", multiple: true, default: [] },
      seed: { type: "string", default: "307" },
      repeat: { type: "string", default: "2" },
      counts: { type: "boolean", default: false },
      profile: { type: "boolean", default: false },
      "summary-file": { type: "string" },
    },
  });
  assert.ok(
    values.base,
    "Name the installed checkout of the older version with --base",
  );
  const base: string = path.resolve(values.base);
  assert.notEqual(base, head, "The two versions need checkouts of their own");
  const repeats: number = Number(values.repeat);
  assert.ok(
    Number.isInteger(repeats) && repeats > 0,
    "Expected a positive repeat count",
  );
  const { readWorkloads } = await import("./internal/readWorkloads.ts");
  const { compareRows: judge } = await import("./internal/compareRows.ts");
  const workloads: ReadonlyMap<string, IMotionWorkload> = await readWorkloads(
    path.join(__dirname, "workloads"),
  );
  const chosen: string[] = values.workload?.split(",") ?? [...workloads.keys()];
  for (const name of chosen)
    assert.ok(workloads.has(name), `Unknown workload ${name}. There are ${[...workloads.keys()].join(", ")}.`);
  const versions: readonly IVersion[] = [
    { name: "base", cwd: base, revision: revision(base) },
    { name: "head", cwd: head, revision: revision(head) },
  ];
  const summary: ISummary = {
    versions,
    cases: [],
    errors: [],
    counts: [],
    profiles: [],
  };
  record({
    type: "environment",
    versions,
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
  const options: string[] = [
    "--seed",
    values.seed,
    ...values.input.flatMap((text: string): string[] => ["--input", text]),
  ];
  const note = (
    workload: string,
    { version, repeat, errors }: ITrial,
  ): void => {
    for (const error of errors)
      summary.errors.push(`\`${workload}\`, ${version}, trial ${repeat}: ${error}`);
  };
  let succeeded: boolean = false;
  try {
    for (const name of chosen) {
      const trials: ITrial[] = [];
      for (let repeat: number = 1; repeat <= repeats; ++repeat)
        for (
          const version of
          repeat % 2 === 1 ? versions : [...versions].reverse()
        )
          trials.push(await runTrial(version, name, options, repeat));
      for (const trial of trials) note(name, trial);
      for (const found of groupCases(name, trials)) {
        const verdict: compareRows.IVerdict = judge(
          workloads.get(name)!,
          found.base,
          found.head,
        );
        // A trial that lost a case has printed fewer rows than the others.
        const lost: VersionName[] = (["base", "head"] as const).filter((
          version: VersionName,
        ): boolean =>
          found[version].length !== 0 && found[version].length !== repeats);
        const faults: string[] = [
          ...verdict.faults,
          ...lost.map((version: VersionName): string => `a trial of ${version} lost the case`),
        ];
        const compared: ICompared = {
          ...found,
          verdict: {
            status: faults.length === 0 ? verdict.status : "fault",
            faults,
          },
        };
        summary.cases.push(compared);
        record({ type: "comparison", ...compared });
      }
      if (values.counts)
        for (const version of versions) {
          const trial: ITrial = await runTrial(
            version,
            name,
            [...options, "--counts"],
            0,
          );
          note(name, trial);
          if (trial.counts !== undefined)
            summary.counts.push({ workload: name, version: version.name, counts: trial.counts });
        }
      if (values.profile) {
        const trial: ITrial = await runTrial(
          versions[1]!,
          name,
          [...options, "--profile"],
          0,
        );
        note(name, trial);
        if (trial.profile !== undefined)
          summary.profiles.push({ workload: name, profile: trial.profile });
      }
    }
    succeeded = summary.errors.length === 0 && summary.cases.length !== 0 &&
      summary.cases.every(({ verdict }: ICompared): boolean => verdict.status !== "fault");
  } finally {
    if (values["summary-file"])
      writeSummary(values["summary-file"], summary, succeeded);
  }
  record({ type: "complete", succeeded });
  if (!succeeded) process.exitCode = 1;
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
