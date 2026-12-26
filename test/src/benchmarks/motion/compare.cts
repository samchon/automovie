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
const { nodeTarget }: typeof import("@automovie/config/node-target") = require(
  "@automovie/config/node-target",
);
const { loadSources }: {
  loadSources(sources: { root: string; benchmarkRoot: string; target: string }): Promise<{ readonly read: IMotionWorkload.IRead }>;
} = require("./loadSources.cts");

type VersionName = "base" | "head";

interface IVersion {
  readonly name: VersionName;
  readonly cwd: string;

  /** The commit or tree that is measured, or the commit checked out in `cwd`. */
  readonly revision: string;

  /** Options by which the runner reads the packages from `revision`. None, it reads them from disk. */
  readonly options: readonly string[];
}

/** What one process of the runner printed. */
interface ITrial {
  readonly version: VersionName;
  readonly repeat: number;
  readonly rows: readonly IMotionRow[];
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

  /** Every number that both versions gave in every trial, by its path in a row. */
  readonly ratios: Readonly<Record<string, IRatio>>;
}

/** The newer version over the older one, within each pair of trials that ran at the same time. */
interface IRatio {
  readonly median: number;
  readonly least: number;
  readonly most: number;
}

interface ISummary {
  readonly versions: readonly IVersion[];
  readonly cases: ICompared[];
  readonly errors: string[];
  readonly profiles: { workload: string; profile: summarizeCpuProfile.ISummary }[];
}

// Measure the motion workloads of this checkout over an older version:
//   node test/src/benchmarks/motion/compare.cts --base <revision> --head <revision> [--workload a,b] [--input name=v1,v2]
// A revision is a commit or a tree, and its packages are read from Git. `--base` also takes the
// folder of another installed checkout. Without `--head` the files on disk are the newer version.
// `--overlay <file>` lays a changed source from disk over that of `--head`. It can be repeated.
// The head without some commits is a tree as well, taken back one commit after the other:
//   git merge-tree --write-tree --merge-base=<commit> <tree> <commit>^
// Both versions run the workloads of this checkout as a pair at the same time, `--repeat` times,
// and the one that starts first changes from pair to pair.
// `--profile` runs once more, apart from the timed trials.
// `--owner-counts` and `--count <name>` go to both versions, as `run.cts` reads them.
const runner: string = path.join(__dirname, "run.cts");
const head: string = path.resolve(__dirname, "../../../..");

function record(fields: object): void {
  process.stdout.write(JSON.stringify(fields) + "\n");
}

function revision(cwd: string, name: string): string {
  return execFileSync("git", ["rev-parse", "--verify", name], { cwd, encoding: "utf8", windowsHide: true }).trim();
}

/** The version that a folder on disk holds. */
function checkedOut(name: VersionName, cwd: string): IVersion {
  return { name, cwd, revision: revision(cwd, "HEAD"), options: [] };
}

/** The version that a commit or tree of this checkout holds. */
function stored(name: VersionName, given: string, overlay: readonly string[]): IVersion {
  const found: string = revision(head, given);
  return {
    name,
    cwd: head,
    revision: found,
    options: ["--tree", found, ...overlay.flatMap((file: string): string[] => ["--overlay", file])],
  };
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
    [runner, "--workload", workload, ...version.options, ...options],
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
    if (stage === "cpu-profile")
      profile = fields as unknown as summarizeCpuProfile.ISummary;
  }
  const status: string | undefined = await exit;
  record({ type: "exit", ...trial, status: status ?? "done" });
  // A row that was not measured also ends the process with 1, and its own case judges it.
  const explained: boolean = errors.length !== 0 ||
    status === "exit code 1" && rows.some(({ outcome }: IMotionRow): boolean => outcome !== "measured");
  if (status !== undefined && !explained) errors.push(status);
  return { version: version.name, repeat, rows, profile, errors };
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
  return new Map([...all].map(([name, values]: [string, number[]]): [string, number] => [name, medianOf(values)]));
}

function medianOf(values: readonly number[]): number {
  const sorted: number[] = [...values].sort((a: number, b: number): number => a - b);
  const middle: number = (sorted.length - 1) / 2;
  return (sorted[Math.floor(middle)]! + sorted[Math.ceil(middle)]!) / 2;
}

/** Divide the numbers of the trials that ran together, so that a load on the machine falls out. */
function ratiosOf({ base, head: latest }: ICase): Record<string, IRatio> {
  if (base.length !== latest.length) return {};
  const pairs = base.map((row: IMotionRow, repeat: number) => ({
    before: numbersOf(row),
    after: numbersOf(latest[repeat]!),
  }));
  const ratios: Record<string, IRatio> = {};
  for (const name of pairs[0]?.before.keys() ?? []) {
    const each: number[] = pairs.flatMap(({ before, after }): number[] => {
      const from: number | undefined = before.get(name);
      const to: number | undefined = after.get(name);
      return from !== undefined && to !== undefined && from > 0 ? [to / from] : [];
    });
    if (each.length === pairs.length)
      ratios[name] = { median: medianOf(each), least: Math.min(...each), most: Math.max(...each) };
  }
  return ratios;
}

/** A change in words. One that some pair contradicts is none. */
function showRatio(ratio: IRatio | undefined): string {
  if (ratio === undefined) return "-";
  const percent = (value: number): string => `${((value - 1) * 100).toFixed(1)}%`;
  const range: string = `${percent(ratio.least)} to ${percent(ratio.most)}`;
  return ratio.least <= 1 && ratio.most >= 1 ? `none (${range})` : `${percent(ratio.median)} (${range})`;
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
  const { versions, cases, errors, profiles } = summary;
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
  for (const { workload, label, verdict, ratios, base: former, head: latter } of cases) {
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
    for (const name of new Set([...before.keys(), ...after.keys()]))
      lines.push(`| ${name} | ${show(before.get(name))} | ${show(after.get(name))} | ${showRatio(ratios[name])} |`);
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
      head: { type: "string" },
      overlay: { type: "string", multiple: true, default: [] },
      workload: { type: "string" },
      input: { type: "string", multiple: true, default: [] },
      seed: { type: "string", default: "307" },
      repeat: { type: "string", default: "5" },
      profile: { type: "boolean", default: false },
      "owner-counts": { type: "boolean", default: false },
      count: { type: "string", multiple: true, default: [] },
      "summary-file": { type: "string" },
    },
  });
  assert.ok(
    values.base,
    "Name the revision or the installed checkout of the older version with --base",
  );
  assert.ok(values.head !== undefined || values.overlay.length === 0, "--overlay needs the revision of --head");
  const versions: readonly [base: IVersion, head: IVersion] = [
    fs.existsSync(values.base)
      ? checkedOut("base", path.resolve(values.base))
      : stored("base", values.base, []),
    values.head === undefined
      ? checkedOut("head", head)
      : stored("head", values.head, values.overlay),
  ];
  assert.notDeepEqual(
    [versions[0].cwd, versions[0].options],
    [versions[1].cwd, versions[1].options],
    "Both sides are the same version",
  );
  const repeats: number = Number(values.repeat);
  assert.ok(
    Number.isInteger(repeats) && repeats > 0,
    "Expected a positive repeat count",
  );
  const { readWorkloads } = await import("./internal/readWorkloads.ts");
  const { compareRows: judge } = await import("./internal/compareRows.ts");
  const { read } = await loadSources({ root: head, benchmarkRoot: head, target: nodeTarget(path.join(head, "test")) });
  const workloads: ReadonlyMap<string, IMotionWorkload> = await readWorkloads(
    path.join(__dirname, "workloads"),
  );
  const chosen: string[] = values.workload?.split(",") ?? [...workloads.keys()];
  for (const name of chosen)
    assert.ok(workloads.has(name), `Unknown workload ${name}. There are ${[...workloads.keys()].join(", ")}.`);
  const summary: ISummary = {
    versions,
    cases: [],
    errors: [],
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
    ...(values["owner-counts"] ? ["--owner-counts"] : []),
    ...values.count.flatMap((name: string): string[] => ["--count", name]),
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
        trials.push(...await Promise.all(
          (repeat % 2 === 1 ? versions : [...versions].reverse())
            .map((version: IVersion): Promise<ITrial> => runTrial(version, name, options, repeat)),
        ));
      for (const trial of trials) note(name, trial);
      for (const found of groupCases(name, trials)) {
        const verdict: compareRows.IVerdict = judge(
          workloads.get(name)!,
          found.base,
          found.head,
          read,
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
          ratios: ratiosOf(found),
        };
        summary.cases.push(compared);
        record({ type: "comparison", ...compared });
      }
      if (values.profile) {
        const trial: ITrial = await runTrial(
          versions[1],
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
