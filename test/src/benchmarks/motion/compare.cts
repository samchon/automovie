import type { IMotionRow } from "./IMotionRow.ts";
import type { IMotionWorkload } from "./IMotionWorkload.ts";
import type { compareTrials } from "./internal/compareTrials.ts";
import type { groupCases } from "./internal/groupCases.ts";
import type { planInputs } from "./internal/planInputs.ts";
import type { summarizeCpuProfile } from "./internal/summarizeCpuProfile.ts";
import type { summarizeTrials } from "./internal/summarizeTrials.ts";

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
const { isDeepStrictEqual, parseArgs }: typeof import("node:util") = require("node:util");
const { nodeTarget }: typeof import("@automovie/config/node-target") = require(
  "@automovie/config/node-target",
);
const { loadSources }: {
  loadSources(
    sources: { root: string; benchmarkRoot: string; target: string; tree?: string; overlay?: readonly string[] },
  ): Promise<{ readonly read: IMotionWorkload.IRead }>;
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
interface ITrial extends groupCases.ITrial {
  readonly totals: readonly { work: unknown; modes: unknown }[];
  readonly profile: summarizeCpuProfile.ISummary | undefined;

  /** What stopped the process or one of its inputs. */
  readonly errors: readonly string[];
}

type ICompared = compareTrials.ICompared;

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
// `--overlay <folder/>` replaces that source subtree, including deletions.
// Prefix either path with `<revision>:` to read it from a 7–40 digit commit hash,
// optionally followed by `^` for its first parent.
// `--session-differences` limits the console copy of session witnesses to sizes and signatures.
// Five timed pairs of `limb` print 3 GB without it.
// Judgement still receives the exact contents. `--overlay <revision>:@sessions` selects the movement comparison.
// Use `@sessions-rig` for the same comparison plus the model rig reader's Geometry and Physics providers.
// Isolate the loose site changes with `--workload loose --base b0bd230372 --head b0bd230372 --overlay 1624f00ae6:@loose`.
// The head without some commits is a tree as well, taken back one commit after the other:
//   git merge-tree --write-tree --merge-base=<commit> <tree> <commit>^
// Both versions run the workloads of this checkout as a pair at the same time, `--repeat` times,
// and the one that starts first changes from pair to pair.
// `--profile` runs once more, apart from the timed trials.
// `--cast-counts`, `--owner-counts` and `--count <name>` go to both versions, outside `--profile`.
// Counted sessions and formations each use one clean control per revision outside the paired samples.
const runner: string = path.join(__dirname, "run.cts");
const head: string = path.resolve(__dirname, "../../../..");

function record(fields: object): void {
  process.stdout.write(JSON.stringify(fields) + "\n");
}

function revision(cwd: string, name: string): string {
  return execFileSync("git", ["--no-optional-locks", "rev-parse", "--verify", name], {
    cwd, encoding: "utf8", windowsHide: true,
  }).trim();
}

/** The version that a folder on disk holds. */
function checkedOut(name: VersionName, cwd: string): IVersion {
  return { name, cwd, revision: revision(cwd, "HEAD"), options: [] };
}

/** The version that a commit or tree of this checkout holds. */
function stored(
  name: VersionName,
  given: string,
  overlay: readonly string[],
): IVersion {
  const found: string = revision(head, given);
  return {
    name,
    cwd: head,
    revision: found,
    options: [
      "--tree",
      found,
      ...overlay.flatMap((file: string): string[] => ["--overlay", file]),
    ],
  };
}

/** Run one workload in one version, in a process of its own. */
async function runTrial(
  version: IVersion,
  workload: string,
  plans: readonly planInputs.IPlan[],
  options: readonly string[],
  repeat: number,
  brief?: (row: Readonly<Record<string, unknown>>) => object,
  control = false,
): Promise<ITrial> {
  const trial = {
    version: version.name,
    revision: version.revision,
    workload,
    options,
    repeat,
    ...(control && { control: "clean" }),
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
  let loaded = false;
  const counted = options.includes("--count") || options.includes("--owner-counts") || options.includes("--cast-counts");
  const totals: { work: unknown; modes: unknown }[] = [];
  const { validWorkTotal } = await import("./internal/validWorkTotal.ts");
  let firstRow = 0;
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
    record({
      type: "observation",
      ...trial,
      result: brief?.(printed) ?? printed,
    });
    const { stage, ...fields } = printed;
    if (stage === "module-load") {
      if (loaded) errors.push("duplicate module load");
      loaded = true;
      const { expandOverlay } = await import("./internal/expandOverlay.ts");
      const names = options.flatMap((flag, i) => flag === "--count" ? [options[i + 1]!] : []);
      const overlays = version.options.flatMap((flag, i) =>
        flag === "--overlay" ? [version.options[i + 1]!] : []);
      const settings = {
        workload,
        revision: version.options.includes("--tree") ? version.revision : "working copy",
        // An unnamed request is encoded as null inside a JSON array.
        inputs: plans.map(({ input, labels }) => ({
          input, labels: labels.map((label) => label ?? null),
        })),
        overlay: await expandOverlay(workload === "reach"
          ? [...overlays, "b6195a79fa1e7477da4c2ed200d2f7224de0aa7d^:packages/compiler/src/internal/test/trial/"]
          : overlays),
        counts: counted ? names : null,
        castCounts: options.includes("--cast-counts"),
        target: nodeTarget(path.join(head, "test")),
        esbuild: (require("esbuild") as { version: string }).version,
        seed: Number(options[options.indexOf("--seed") + 1]),
        node: process.version,
        v8: process.versions.v8,
        threads: os.availableParallelism(),
        cpu: os.cpus()[0]?.model,
      };
      for (const [key, expected] of Object.entries(settings))
        if (!isDeepStrictEqual(fields[key], expected))
          errors.push(`different ${key}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(fields[key])}`);
    }
    if (stage === "row") rows.push(fields as unknown as IMotionRow);
    if (stage === "work-total") {
      const index = totals.length;
      const work = fields.work;
      if (!counted || !plans[index] || fields.workload !== workload ||
          !isDeepStrictEqual(fields.input, plans[index]!.input) ||
          rows.length - firstRow !== plans[index]!.labels.length ||
          !validWorkTotal(rows.slice(firstRow), work, fields.modes))
        errors.push("unexpected or invalid work total for input " + index);
      else totals.push({ work, modes: fields.modes });
      firstRow = rows.length;
    }
    if (stage === "error") errors.push(JSON.stringify(fields));
    if (stage === "cpu-profile")
      profile = fields as unknown as summarizeCpuProfile.ISummary;
  }
  const status: string | undefined = await exit;
  if (counted && totals.length !== plans.length)
    errors.push("expected " + plans.length + " complete input totals, received " + totals.length);
  if (status === undefined && !loaded) errors.push("missing module load");
  record({ type: "exit", ...trial, status: status ?? "done" });
  // A row that was not measured also ends the process with 1, and its own case judges it.
  const explained: boolean = status === "exit code 1" && (
    errors.length !== 0 || rows.some(({ outcome }: IMotionRow): boolean => outcome !== "measured")
  );
  if (status !== undefined && !explained) errors.push(status);
  return { version: version.name, repeat, rows, profile, errors, totals };
}

/** A pair on either side of equality leaves the direction undecided. */
function showRatio(ratio: summarizeTrials.IStats | undefined): string {
  if (ratio === undefined) return "-";
  const percent = (value: number): string => `${((value - 1) * 100).toFixed(1)}%`;
  const range: string = `${percent(ratio.least)} to ${percent(ratio.most)}`;
  return ratio.samples < 2 || (ratio.least <= 1 && ratio.most >= 1)
    ? `undecided (${range})`
    : `${percent(ratio.median)} (${range})`;
}

function show(value: number | undefined): string {
  if (value === undefined) return "-";
  return Number.isInteger(value) ? String(value) : value.toPrecision(4);
}

function showSeries(stats: summarizeTrials.IStats | undefined): string {
  if (!stats) return "-";
  return `${stats.samples} / ${show(stats.median)} / ${show(stats.least)}–${show(stats.most)}`;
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
  if (
    cases.some(({ base, head }) => [...base, ...head].some((row) => row.work !== undefined))
  )
    lines.push("Compiler work was counted. Times from those runs are excluded.", "");
  if (errors.length !== 0)
    lines.push("### Errors", "", ...errors.map((
    error: string,
  ): string => `- ${error}`), "");
  for (
    const { workload, label, verdict, ratios, columns } of
    cases
  ) {
    lines.push(
      `### \`${workload}\` ${label}: ${verdict.status}`,
      "",
      ...verdict.faults.map((fault: string): string => `- ${fault}`),
    );
    if (verdict.faults.length !== 0) lines.push("");
    if (verdict.status !== "equal" || Object.keys(columns).length === 0) continue;
    lines.push(
      "| Number | Base (n / median / range) | Head (n / median / range) | Paired change |",
      "| --- | --- | --- | --- |",
    );
    for (const [name, column] of Object.entries(columns))
      lines.push(`| ${name} | ${showSeries(column.base)} | ${showSeries(column.head)} | ${showRatio(ratios[name])} |`);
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
    const { solve, rates, share } = profile.pose;
    const { total, knots, checks } = profile.corrections;
    const { clearances } = profile;
    lines.push(
      "",
      "| Path | Samples | Inclusive µs |",
      "| --- | --- | --- |",
      `| Pose solve | ${solve.samples} | ${solve.us ?? "-"} |`,
      `| yieldRates under pose solve | ${rates.samples} | ${rates.us ?? "-"} |`,
      `| correctSpans | ${total.samples} | ${total.us ?? "-"} |`,
      `| solveSecond under correctSpans | ${knots.samples} | ${knots.us ?? "-"} |`,
      `| leg check under correctSpans | ${checks.samples} | ${checks.us ?? "-"} |`,
      `| measureClearances across all stages | ${clearances.samples} | ${clearances.us ?? "-"} |`,
      "",
      `Share of pose solve time in yieldRates is ${share === null ? "unmeasured" : `${(100 * share).toFixed(3)}%`}.`,
      "",
      "| Function | Place | Self ms |",
      "| --- | --- | --- |",
    );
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
      "cast-counts": { type: "boolean", default: false },
      count: { type: "string", multiple: true, default: [] },
      "session-differences": { type: "boolean", default: false },
      "summary-file": { type: "string" },
    },
  });
  assert.ok(
    values.base,
    "Name the revision or the installed checkout of the older version with --base",
  );
  assert.ok(
    values.head !== undefined || values.overlay.length === 0,
    "--overlay needs the revision of --head",
  );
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
  const { compareTrials: judge } = await import("./internal/compareTrials.ts");
  const { comparedFields } = await import("./internal/comparedFields.ts");
  const { groupCases } = await import("./internal/groupCases.ts");
  const { planInputs } = await import("./internal/planInputs.ts");
  const { expandOverlay } = await import("./internal/expandOverlay.ts");
  const extra = new Set(["sessions", "plan", "footing", "loose"]);
  let comparator: IMotionWorkload.IRead | undefined;
  const workloads: ReadonlyMap<string, IMotionWorkload> = await readWorkloads(
    path.join(__dirname, "workloads"),
    values.workload?.split(",").some((name) => extra.has(name)),
  );
  const chosen: string[] = values.workload?.split(",") ??
    [...workloads.keys()].filter((name) => !extra.has(name));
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
    repeats,
    paired: true,
    seed: values.seed,
    inputs: values.input,
    githubRun: process.env.GITHUB_RUN_ID,
    githubAttempt: process.env.GITHUB_RUN_ATTEMPT,
  });
  if (values["cast-counts"])
    assert.deepEqual(chosen, ["cast"], "--cast-counts needs --workload cast");
  const { comparisonReader } = await import("./internal/comparisonReader.ts");
  const { describeWitness } = await import("./internal/describeWitness.ts");
  const brief = values["session-differences"] ? describeWitness : undefined;
  if (brief) {
    assert.deepEqual(
      chosen,
      ["sessions"],
      "--session-differences needs --workload sessions",
    );
    assert(
      !values.profile,
      "--session-differences and --profile are separate runs",
    );
  }
  const inputs: string[] = [
    "--seed",
    values.seed,
    ...values.input.flatMap((text: string): string[] => ["--input", text]),
  ];
  const options: string[] = [
    ...inputs,
    ...(values["owner-counts"] ? ["--owner-counts"] : []),
    ...(values["cast-counts"] ? ["--cast-counts"] : []),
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
      const workload = workloads.get(name)!;
      const plans = planInputs(workload, values.input);
      const counted = values["owner-counts"] || values["cast-counts"] || values.count.length !== 0;
      // Clean controls use the same versions, seed and input order in fresh
      // processes. They never contribute samples to either measured series.
      const controls = counted
        ? await Promise.all(versions.map((version) =>
            runTrial(version, name, plans, inputs, 1, brief, true)))
        : undefined;
      const references = controls && groupCases(name, plans, controls, 1);
      for (const control of controls ?? []) note(name + " clean", control);
      for (const reference of references ?? [])
        for (const fault of reference.faults)
          summary.errors.push(`${name} clean, ${reference.label}: ${fault}`);
      const trials: ITrial[] = [];
      for (let repeat: number = 1; repeat <= repeats; ++repeat)
        trials.push(...await Promise.all(
          (repeat % 2 === 1 ? versions : [...versions].reverse())
            .map((version: IVersion): Promise<ITrial> => runTrial(version, name, plans, options, repeat, brief)),
        ));
      for (const trial of trials) {
        note(name, trial);
        if (counted) {
          const first = trials.find((item) => item.version === trial.version)!;
          if (!isDeepStrictEqual(first.totals, trial.totals))
            summary.errors.push(name + " " + trial.version + " changed total work at repeat " + trial.repeat);
        }
      }
      if (values.profile) {
        const trial = await runTrial(versions[1], name, plans, [...inputs, "--profile"], 0);
        note(name, trial);
        const reference = (controls ?? trials).find((item) => item.version === "head")!;
        if (!trial.profile || trial.rows.length !== reference.rows.length)
          summary.errors.push(name + " incomplete profile or changed row count");
        else {
          for (const [index, row] of trial.rows.entries()) {
            const clean = reference.rows[index]!;
            for (const key of comparedFields(clean, row))
              if (!isDeepStrictEqual(clean[key], row[key]))
                summary.errors.push(name + " profile row " + index + " changed " + key);
          }
          if (summary.errors.length === 0)
            summary.profiles.push({ workload: name, profile: trial.profile });
        }
      }
      const failed = summary.errors.length !== 0 || [...(controls ?? []), ...trials].some((trial) => trial.errors.length !== 0);
      const started = performance.now();
      if (brief) record({ type: "comparison-start", workload: name });
      const reader = await comparisonReader(workload, comparator, async () =>
        (await loadSources({
          root: head, benchmarkRoot: head, target: nodeTarget(path.join(head, "test")),
          ...(values.head === undefined ? {} : { tree: versions[1].revision, overlay: await expandOverlay(values.overlay) }),
        })).read);
      comparator ??= reader;
      if (brief)
        record({ type: "comparison-ready", modules: !!reader, elapsedMs: performance.now() - started });
      const cases = groupCases(name, plans, trials, repeats, values.count);
      const judged = judge(
        workload, cases, references, failed,
        reader ?? (() => assert.fail("No comparison module requested")),
        counted,
      );
      const first = judged.find(({ verdict }) => verdict.status === "fault");
      if (first)
        record({
          type: "first-failure",
          workload: name,
          label: first.label,
          input: first.base[0]?.input ?? first.head[0]?.input,
          request: first.base[0]?.case ?? first.head[0]?.case,
          faults: first.verdict.faults,
        });
      for (const compared of judged) {
        summary.cases.push(compared);
        record({ type: "comparison", ...compared, ...(brief && {
          base: compared.base.map(brief), head: compared.head.map(brief),
        }) });
      }
      if (brief)
        record({ type: "comparison-end", elapsedMs: performance.now() - started });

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
