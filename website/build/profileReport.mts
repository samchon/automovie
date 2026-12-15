import assert from "node:assert/strict";
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import type { IProfilePlacement, IProfilePlacements, IProfileRow, IProfileTiming } from "./profileTypes.mjs";

interface IAssertion {
  fullName: string;
  duration: number | null;
  status: string;
}

interface ITestFile {
  name: string;
  status: string;
  assertionResults: IAssertion[];
}

interface IReport {
  testResults: ITestFile[];
}

interface ITest extends IAssertion {
  file: string;
}

/** Keep names from the checkout and test fixtures inside one Markdown cell. */
function cell(value: string): string {
  return value.replace(/[|\r\n<>]/g, " ").slice(0, 190);
}

/** Rank every timed assertion together, independent of its verdict. */
function tests(path: string): string[] {
  const report: IReport = JSON.parse(readFileSync(path, "utf8"));
  const rows: ITest[] = report.testResults.flatMap((file: ITestFile): ITest[] =>
    file.assertionResults.map((test: IAssertion): ITest => ({
      ...test,
      file: file.name.split("/src/").pop()!,
    })),
  );
  assert(rows.length > 0, "No motion assertions reported");
  const timed: ITest[] = rows.filter((row: ITest): boolean => row.duration != null);
  timed.sort((a: ITest, b: ITest): number => b.duration! - a.duration!);
  return [
    "## Motion unit tests",
    "",
    `${rows.length} assertions in ${report.testResults.length} files. ${rows.length - timed.length} without a duration.`,
    "Slowest assertions by elapsed time. Download motion-test-profile for every verdict and collection error.",
    "",
    "| ms | Verdict | File | Test |",
    "|---:|---|---|---|",
    ...timed.slice(0, 30).map((row: ITest): string =>
      `| ${row.duration!.toFixed(2)} | ${cell(row.status)} | ${cell(row.file)} | ${cell(row.fullName)} |`),
  ];
}

/** Require one result per inventory position, with no cross-revision joins. */
function profiles(directory: string): string[] {
  const rows: IProfileRow[] = [];
  const positions: Set<number> = new Set();
  const ids: Set<string> = new Set();
  const motions: Set<string> = new Set();
  const measured: Set<string> = new Set();
  const counts: Map<string, number> = new Map();
  let missingScenes: number = 0;
  let missingMotions: number = 0;
  let planned: number = 0;
  let unstaged: number = 0;
  const files: (string | number)[] = directory === "-" ? [0] :
    readdirSync(directory).filter((name: string): boolean => name.endsWith(".jsonl"))
      .map((name: string): string => join(directory, name));
  for (const file of files) {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      if (!line) continue;
      const row: IProfileRow = JSON.parse(line);
      assert.equal(row.revision, process.env.GITHUB_SHA ?? "local");
      assert.equal(row.total, rows[0]?.total ?? row.total);
      assert(Number.isInteger(row.index) && row.index >= 0 && row.index < row.total);
      assert(!positions.has(row.index) && !ids.has(row.id), "Duplicate profile " + row.id);
      positions.add(row.index);
      ids.add(row.id);
      for (const motion of row.motions) {
        motions.add(motion);
        if (row.timing) measured.add(motion);
      }
      counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
      if (row.status === "missing") {
        if (row.id.startsWith("scene:")) ++missingScenes;
        else ++missingMotions;
        if (row.gap === "planned-scene") ++planned;
        if (row.gap === "unstaged-law") ++unstaged;
      }
      rows.push(row);
    }
  }
  assert(rows.length > 0, "No profile results");
  const total: number = rows[0]!.total;
  if (rows.length !== total || counts.get("measured") !== total) process.exitCode = 1;
  const timed: IProfileRow[] = rows.filter((row: IProfileRow): boolean => row.timing !== null);
  const groups: Map<string, IProfileTiming[]> = new Map();
  const causes: Map<string, number> = new Map();
  let preparationMs: number = 0;
  let overrunMs: number = 0;
  let refusedMs: number = 0;
  let timeoutMs: number = 0;
  for (const row of rows) {
    if (row.status === "refused") refusedMs += row.elapsedMs;
    if (row.status === "timeout") timeoutMs += row.elapsedMs;
    if (row.timing) {
      const t: IProfileTiming = row.timing;
      preparationMs += t.preparationMs;
      // Each take must fit its own film clock. Spare time cannot offset another take.
      if (row.status === "slow" && t.durationSeconds > 0)
        overrunMs += Math.max(0, t.preparationMs + t.samplingMs - t.durationSeconds * 1000);
      const group: string = row.id.split(":")[0]! + " | " + row.status;
      const values: IProfileTiming[] = groups.get(group) ?? [];
      values.push(row.timing);
      groups.set(group, values);
    }
    if (row.refusal) {
      const axis: string = row.refusal.axis.replace(/\[\d+\]/g, "[]");
      const key: string = row.refusal.kind + " " + axis;
      causes.set(key, (causes.get(key) ?? 0) + 1);
    }
  }
  /** Nearest rank across cases. Each completed case has equal weight. */
  function distribution(values: number[], places: number): string {
    values.sort((a: number, b: number): number => a - b);
    return [0.5, 0.95, 1]
      .map((p: number): string => values[Math.ceil(values.length * p) - 1]!.toFixed(places))
      .join(" | ");
  }
  function rank(label: string, cost?: (row: IProfileRow) => number): string[] {
    if (cost) timed.sort((a: IProfileRow, b: IProfileRow): number => cost(b) - cost(a));
    return [
      "",
      "### " + label,
      "",
      "| Case | Verdict | Prepare ms | Prepare / film | Sample ms | ms/frame | Pack ms | Frames |",
      "|---|---|---:|---:|---:|---:|---:|---:|",
      ...timed.slice(0, 20).map((row: IProfileRow): string => {
        const t: IProfileTiming = row.timing!;
        return `| ${cell(row.id)} | ${row.status} | ${t.preparationMs.toFixed(2)} | ${t.preparationToFilm?.toFixed(3) ?? "n/a"} | ${t.samplingMs.toFixed(2)} | ${t.msPerFrame.toFixed(3)} | ${t.packingMs?.toFixed(2) ?? "n/a"} | ${t.frames} |`;
      }),
    ];
  }
  timed.sort((a: IProfileRow, b: IProfileRow): number => b.timing!.preparationMs - a.timing!.preparationMs);
  const concentration: string[] = [];
  let cumulativeMs: number = 0;
  for (let i: number = 0; i < Math.min(100, timed.length); ++i) {
    cumulativeMs += timed[i]!.timing!.preparationMs;
    if (i === 19 || i === 99 || i === timed.length - 1)
      concentration.push(`top ${i + 1} took ${(cumulativeMs / 1000).toFixed(2)} s`);
  }
  const placements: IProfileRow[] = rows.filter((row: IProfileRow): boolean => row.placements?.longest !== undefined)
    .sort((a: IProfileRow, b: IProfileRow): number => b.placements!.longest!.elapsedMs - a.placements!.longest!.elapsedMs);
  return [
    "## Motion trials and scene takes",
    "",
    `${rows.length}/${total} results. ${measured.size}/${motions.size} motion names have a completed take.`,
    [...counts].map(([status, count]): string => `${status} ${count}`).join(", "),
    `Scenes without takes ${missingScenes}. Motion names without fixtures ${missingMotions}.`,
    `Planned scenes ${planned}. Entity laws without standalone takes ${unstaged}. Other motion fixtures needed ${missingMotions - unstaged}.`,
    "Unfinished takes by last observed stage " + (["preparation", "recording", "assembly"] as const)
      .map((stage): string => stage + " " + rows.filter((row: IProfileRow): boolean => row.stoppedIn === stage).length)
      .join(", ") + ". Recording includes streamed packing.",
    "",
    "Times cover a whole take. A slow take exceeds its film duration in preparation plus sampling or its frame interval in mean sampling time.",
    `Completed preparation ${(preparationMs / 1000).toFixed(2)} s${concentration.length ? ", " + concentration.join(", ") : ""}. Slow takes exceeded their film durations by ${(overrunMs / 1000).toFixed(2)} s in total.`,
    `Refused takes consumed ${(refusedMs / 1000).toFixed(2)} s. Timed-out takes consumed ${(timeoutMs / 1000).toFixed(2)} s.`,
    "Download motion-profile for all names, elapsed times and refusals. Replay a row with `node --experimental-strip-types website/build/profile.mts --case <id>`.",
    "",
    "### Completed cases",
    "",
    "Gallery scenes, solo trials and fixtures include their entry actions. Human and entity rows sample the SDK directly without packing a track. Percentiles use the nearest rank across cases.",
    "",
    "| Kind | Verdict | Count | Prepare p50 ms | p95 | Max | Prepare ≥5 s | Sample p50 ms/frame | p95 | Max |",
    "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...[...groups].sort(([a], [b]): number => a.localeCompare(b)).map(([group, values]): string => {
      const prep: number[] = values.map((t) => t.preparationMs);
      return `| ${group} | ${values.length} | ${distribution(prep, 2)} | ${prep.filter((ms) => ms >= 5000).length} | ${distribution(values.map((t) => t.msPerFrame), 3)} |`;
    }),
    "",
    "### First located refusal by kind and input",
    "",
    ...[...causes].sort(([, a], [, b]): number => b - a)
      .map(([key, count]): string => `- ${cell(key)} (${count})`),
    ...rank("Slowest preparation"),
    ...rank("Preparation relative to film duration", (row: IProfileRow): number => row.timing!.preparationToFilm ?? -1),
    ...rank("Slowest sampling", (row: IProfileRow): number => row.timing!.msPerFrame),
    ...(placements.length ? [
      "",
      "### Longest completed outer placement per take",
      "",
      "Worker checkpoints on interruption cover only the observed prefix. Placement times overlap preparation.",
      "",
      "| Case | Verdict | Performer and action | Longest ms | Placements | Total ms |",
      "|---|---|---|---:|---:|---:|",
      ...placements.slice(0, 20).map((row: IProfileRow): string => {
        const summary: IProfilePlacements = row.placements!;
        const longest: IProfilePlacement = summary.longest!;
        return `| ${cell(row.id)} | ${row.status} | ${cell(longest.performer + "." + longest.act)} | ${longest.elapsedMs.toFixed(2)} | ${summary.count} | ${summary.elapsedMs.toFixed(2)} |`;
      }),
    ] : []),
    "",
    "### Incomplete measurements",
    "",
    ...rows.filter((row: IProfileRow): boolean => row.timing === null)
      .sort((a: IProfileRow, b: IProfileRow): number => b.elapsedMs - a.elapsedMs)
      .slice(0, 30).map((row: IProfileRow): string =>
        `- ${cell(row.id)} (${row.status}, ${row.elapsedMs.toFixed(1)} ms` +
        (row.stoppedIn ? `, ${row.stoppedIn} ${row.stageElapsedMs!.toFixed(1)} ms` : "") +
        (row.lastObserved ? `, last observed ${cell(row.lastObserved.placement)} ${row.lastObserved.ageMs.toFixed(1)} ms earlier` : "") +
        `) ${cell(row.reason ?? "")}`),
  ];
}

const [mode, input] = process.argv.slice(2);
assert(input && (mode === "--tests" || mode === "--profiles"));
const summary: string = (mode === "--tests" ? tests(input) : profiles(input)).join("\n") + "\n";
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
else console.log(summary);
