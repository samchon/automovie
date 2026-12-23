import assert from "node:assert/strict";

import type {
  IProfileActionOutcomes,
  IProfileCheck,
  IProfilePlacement,
  IProfilePlacements,
  IProfileRow,
  IProfileShardDiagnostics,
  IProfileTiming,
  IProfileWorkCount,
} from "./profileTypes.mjs";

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
export function summarizeTests(report: IReport): string[] {
  const rows: ITest[] = report.testResults.flatMap((file: ITestFile): ITest[] =>
    file.assertionResults.map((test: IAssertion): ITest => ({
      ...test,
      file: file.name.replaceAll("\\", "/").split("/src/").pop()!,
    })),
  );
  assert(rows.length > 0, "No motion assertions reported");
  const timed: ITest[] = rows.filter(
    (row: ITest): boolean => row.duration !== null && row.duration !== undefined,
  );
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

/** The CLI writes the summary even when the coverage check fails. */
export interface IProfileSummary {
  status: 0 | 1;
  lines: string[];
}

/** Missing shard output has an inventory position but no case name. */
function missingIndices(positions: Set<number>, total: number): string[] {
  const gaps: string[] = [];
  let next: number = 0;
  for (const index of [...positions].sort((a, b) => a - b).concat(total)) {
    if (index > next) gaps.push(index === next + 1 ? String(next) : `${next}-${index - 1}`);
    next = index + 1;
  }
  return gaps;
}

/** Report the first observed error separately from the terminal verdict. */
function incomplete(row: IProfileRow): string {
  let line: string = `- ${cell(row.id)} (${row.status}, ${row.elapsedMs.toFixed(1)} ms`;
  if (row.stoppedIn) {
    line += ", " + row.stoppedIn;
    if (row.stageElapsedMs !== undefined) line += ` ${row.stageElapsedMs.toFixed(1)} ms`;
  }
  if (row.lastObserved) {
    const { phase, placement, ageMs, finished } = row.lastObserved;
    line += `, last observed ${phase ? phase + " " : ""}${cell(placement)}${finished ? " finished" : ""} ${ageMs.toFixed(1)} ms earlier`;
  }
  line += ")";
  const first = row.firstFinding;
  const located = first ?? row.refusal;
  if (located) {
    const action: string = [located.performer, located.act].filter(Boolean).join(".");
    const where: string = action && located.instance ? `${action}#${located.instance}` : action;
    const fields: string[] = [[where, located.kind, located.axis].filter(Boolean).join(" ")];
    if (first?.reason) fields.push(String(first.reason));
    if (first?.value !== undefined) fields.push("value " + first.value);
    for (const bound of ["minimum", "maximum"])
      if (first?.[bound] !== undefined)
        fields.push(`${bound} ${first[bound]}${first.unit ? " " + first.unit : ""}`);
    if (first?.filmTime !== undefined) fields.push(`at ${first.filmTime} s`);
    line += " first finding " + fields.filter(Boolean).map(cell).join(", ");
  }
  const reason: string | undefined = row.reason || row.missing || row.gap;
  if (reason && reason !== first?.reason) line += ". " + cell(reason);
  return line;
}

/**
 * Why a played take's check cannot count as judged, or undefined when it can.
 * A take without a reading is admitted but unverified; it is not a failure
 * here and never counts as passed.
 */
export function checkFailure(row: IProfileRow): string | undefined {
  if (row.played !== true || row.timing === null) return undefined;
  const check: IProfileCheck | undefined = row.check;
  if (check === undefined) return "not judged";
  const causes: string[] = [];
  if (check.verdict === "failed" || check.verdict === "timeout")
    causes.push(check.verdict + (check.failure ? " " + check.failure.split("\n", 1)[0] : ""));
  if (check.mismatches > 0 && check.firstMismatch)
    causes.push(`${check.mismatches} scene frames differ from the film take, first ${check.firstMismatch.channel} at frame ${check.firstMismatch.frame} (${check.firstMismatch.seconds} s)`);
  else if (check.mismatches > 0) causes.push(`${check.mismatches} scene frames differ from the film take`);
  else if (check.compared === 0 && check.verdict !== "failed" && check.verdict !== "timeout")
    causes.push("no scene frame was compared with the film take");
  if (check.reprepared > 0) causes.push(`${check.reprepared} preparations started while sampling the scene rate`);
  return causes.length === 0 ? undefined : causes.join("; ");
}

/**
 * Alignment trials beyond one final verification per alignment. Plan items 35
 * and 36 find the meeting time from the feasible ranges, so a whole placement
 * runs only to verify the result. An interrupted take counts its finished
 * trials but not the alignment still running them, so it is not compared.
 */
export function alignmentExcess(row: IProfileRow): number {
  if (row.lastObserved !== undefined) return 0;
  const phases: IProfilePlacements["phases"] = row.placements?.phases;
  return Math.max(0, (phases?.alignmentTrial?.count ?? 0) - (phases?.alignment?.count ?? 0));
}

/** Parsed rows and line-level syntax errors from one shard JSONL stream. */
export interface IParsedProfileLines {
  rows: IProfileRow[];
  parseErrors: string[];
}

/** Decode one shard JSONL stream, stripping a leading UTF-8 BOM and naming malformed lines. */
export function parseProfileLines(source: string, content: string): IParsedProfileLines {
  const rows: IProfileRow[] = [];
  const parseErrors: string[] = [];
  const normalized: string = content.startsWith("\uFEFF") ? content.slice(1) : content;
  const lines: string[] = normalized.split(/\r?\n/);
  for (let i: number = 0; i < lines.length; ++i) {
    const line: string = lines[i]!;
    if (!line.trim()) continue;
    try {
      const parsed: unknown = JSON.parse(line);
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed) ||
          typeof (parsed as { id?: unknown }).id !== "string" ||
          typeof (parsed as { status?: unknown }).status !== "string") {
        parseErrors.push(`${source}:${i + 1}: expected a profile row object`);
        continue;
      }
      rows.push(parsed as IProfileRow);
    } catch (error: unknown) {
      const detail: string = error instanceof Error ? error.message : String(error);
      parseErrors.push(`${source}:${i + 1}: ${detail}`);
    }
  }
  return { rows, parseErrors };
}

/**
 * Classified requests evaluated again. Each distinct request is computed once;
 * a repeat counts unless the owner reported it as a hit that evaluated nothing.
 */
export function evaluatedAgain(count: IProfileWorkCount): number {
  return Math.max(0, count.calls - count.unique - count.unclassified - count.hits - (count.verifies ?? 0));
}

/** Require one result per inventory position, with no cross-revision joins. */
export function summarizeProfiles(
  rows: readonly IProfileRow[],
  revision: string,
  shards?: IProfileShardDiagnostics,
): IProfileSummary {
  const emptyFiles: readonly string[] = shards?.emptyFiles ?? [];
  const parseErrors: readonly string[] = shards?.parseErrors ?? [];
  if (rows.length === 0) {
    return {
      status: 1,
      lines: [
        "## Motion trials and scene takes",
        "",
        `0 results collected for revision ${cell(revision)}.`,
        ...(shards === undefined ? [] : [
          `${shards.files} shard file(s) read. ${emptyFiles.length} empty. ${parseErrors.length} malformed line(s).`,
        ]),
        ...(emptyFiles.length === 0 ? [] : [
          "",
          `Empty shard files (${emptyFiles.length}): ${emptyFiles.map(cell).join(", ")}.`,
        ]),
        ...(parseErrors.length === 0 ? [] : [
          "",
          `Malformed shard lines (${parseErrors.length}):`,
          ...parseErrors.slice(0, 40).map((issue: string): string => `- ${cell(issue)}`),
        ]),
      ],
    };
  }
  const positions: Set<number> = new Set();
  const ids: Set<string> = new Set();
  const motions: Set<string> = new Set();
  const measured: Set<string> = new Set();
  const counts: Map<string, number> = new Map();
  let missingScenes: number = 0;
  let missingMotions: number = 0;
  let planned: number = 0;
  let unstaged: number = 0;
  for (const row of rows) {
    assert.equal(row.revision, revision);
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
  }
  const total: number = rows[0]!.total;
  const played: IProfileRow[] = rows.filter((row: IProfileRow): boolean => row.played === true);
  const judged: IProfileRow[] = played.filter((row: IProfileRow): boolean => row.timing !== null);
  const failedChecks: [IProfileRow, string][] = judged.flatMap((row: IProfileRow): [IProfileRow, string][] => {
    const failure: string | undefined = checkFailure(row);
    return failure === undefined ? [] : [[row, failure]];
  });
  const verdicts: Map<string, number> = new Map();
  for (const row of judged) {
    const verdict: string = row.check?.verdict ?? "unjudged";
    verdicts.set(verdict, (verdicts.get(verdict) ?? 0) + 1);
  }
  const excess: IProfileRow[] = rows.filter((row: IProfileRow): boolean => alignmentExcess(row) > 0)
    .sort((a: IProfileRow, b: IProfileRow): number => alignmentExcess(b) - alignmentExcess(a) || a.index - b.index);
  const repeated: [IProfileRow, IProfileWorkCount, number][] = rows.flatMap((row: IProfileRow) =>
    (row.work ?? []).map((count: IProfileWorkCount): [IProfileRow, IProfileWorkCount, number] => [row, count, evaluatedAgain(count)]))
    .filter(([, , again]: [IProfileRow, IProfileWorkCount, number]): boolean => again > 0)
    .sort((a, b): number => b[2] - a[2]);
  const unobservedBoundaries: string[] = [...new Set(rows.flatMap((row: IProfileRow): readonly string[] => row.unobserved ?? []))]
    .sort((a: string, b: string): number => a.localeCompare(b));
  const status: 0 | 1 = rows.length === total && counts.get("measured") === total &&
    failedChecks.length === 0 && excess.length === 0 && repeated.length === 0 &&
    emptyFiles.length === 0 && parseErrors.length === 0 ? 0 : 1;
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
    // An interruption may retain only a checkpoint. A later dependency
    // refusal must not displace it or count the same case a second time.
    const first = row.firstFinding ?? row.refusal;
    if (row.timing === null && typeof first?.kind === "string" && typeof first.axis === "string") {
      const key: string = first.kind + " " + first.axis.replace(/\[\d+\]/g, "[]");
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
  const actionTotals: IProfileActionOutcomes = {
    admitted: 0,
    undecided: 0,
    infeasible: 0,
    blocked: 0,
  };
  let actionObservedCases: number = 0;
  for (const row of rows) {
    if (row.actionOutcomes !== undefined) {
      ++actionObservedCases;
      actionTotals.admitted += row.actionOutcomes.admitted;
      actionTotals.undecided += row.actionOutcomes.undecided;
      actionTotals.infeasible += row.actionOutcomes.infeasible;
      actionTotals.blocked += row.actionOutcomes.blocked;
    }
  }
  const actionUnobservedCases: number = rows.length - actionObservedCases;
  const actionTotal: number =
    actionTotals.admitted +
    actionTotals.undecided +
    actionTotals.infeasible +
    actionTotals.blocked;
  const actionSummaryLine: string = actionObservedCases === 0
    ? `Action pass rate: 0/${rows.length} cases observed (${actionUnobservedCases} unobserved; never inferred from scene status).`
    : `Action pass rate (observed in ${actionObservedCases}/${rows.length} cases; ${actionUnobservedCases} unobserved): ` +
      `admitted ${actionTotals.admitted}/${actionTotal} (${actionTotal > 0 ? ((actionTotals.admitted / actionTotal) * 100).toFixed(1) + "%" : "n/a"}), ` +
      `undecided ${actionTotals.undecided}, infeasible ${actionTotals.infeasible}, blocked ${actionTotals.blocked}.`;
  const lines: string[] = [
    "## Motion trials and scene takes",
    "",
    `${rows.length}/${total} results. ${measured.size}/${motions.size} motion names have a completed take.`,
    [...counts].map(([status, count]: [string, number]): string => `${status} ${count}`).join(", "),
    actionSummaryLine,
    `Scenes without takes ${missingScenes}. Motion names without fixtures ${missingMotions}.`,
    `Planned scenes ${planned}. Entity laws without standalone takes ${unstaged}. Other motion fixtures needed ${missingMotions - unstaged}.`,
    "Unfinished takes by last observed stage " + (["preparation", "recording", "assembly"] as const)
      .map((stage: string): string => stage + " " + rows.filter((row: IProfileRow): boolean => row.stoppedIn === stage).length)
      .join(", ") + ". Recording includes streamed packing.",
    "",
    "Times cover a whole take. A slow take exceeds its film duration in preparation plus sampling or its frame interval in mean sampling time.",
    `Completed preparation ${(preparationMs / 1000).toFixed(2)} s${concentration.length ? ", " + concentration.join(", ") : ""}. Slow takes exceeded their film durations by ${(overrunMs / 1000).toFixed(2)} s in total.`,
    `Refused takes consumed ${(refusedMs / 1000).toFixed(2)} s. Timed-out takes consumed ${(timeoutMs / 1000).toFixed(2)} s.`,
    "Download motion-profile for all names, elapsed times and refusals. Replay a row with `node --experimental-strip-types website/scripts/profile.mts --case <id>`.",
    "",
    "### Completed cases",
    "",
    "Gallery scenes, solo trials and fixtures include their entry actions. Human and entity rows sample the SDK directly without packing a track. Percentiles use the nearest rank across cases.",
    "",
    "| Kind | Verdict | Count | Prepare p50 ms | p95 | Max | Prepare ≥5 s | Sample p50 ms/frame | p95 | Max |",
    "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...[...groups].sort(([a]: [string, IProfileTiming[]], [b]: [string, IProfileTiming[]]): number => a.localeCompare(b))
      .map(([group, values]: [string, IProfileTiming[]]): string => {
        const prep: number[] = values.map((t: IProfileTiming): number => t.preparationMs);
        const samples: number[] = values.map((t: IProfileTiming): number => t.msPerFrame);
        return `| ${group} | ${values.length} | ${distribution(prep, 2)} | ${prep.filter((ms: number): boolean => ms >= 5000).length} | ${distribution(samples, 3)} |`;
      }),
    "",
    "### First located finding by kind and input",
    "",
    ...[...causes].sort(([, a]: [string, number], [, b]: [string, number]): number => b - a)
      .map(([key, count]: [string, number]): string => `- ${cell(key)} (${count})`),
    ...rank("Slowest preparation"),
    ...rank("Preparation relative to film duration", (row: IProfileRow): number => row.timing!.preparationToFilm ?? -1),
    ...rank("Slowest sampling", (row: IProfileRow): number => row.timing!.msPerFrame),
    ...(rows.some((row) => row.placements?.phases !== undefined) ? [
      "",
      "### Completed preparation phases",
      "",
      "Exclusive phase time excludes nested phases. A placement and a phase can overlap, so their times cannot be added. Interrupted takes include completed spans only.",
      "",
      "| Case | Verdict | Phase | Count | Exclusive ms |",
      "|---|---|---|---:|---:|",
      ...rows.flatMap((row) => Object.entries(row.placements?.phases ?? {}).map(
        ([phase, span]) => ({ row, phase, span }),
      )).sort((a, b) => b.span.exclusiveMs - a.span.exclusiveMs)
        .slice(0, 20).map(({ row, phase, span }) =>
          `| ${cell(row.id)} | ${row.status} | ${cell(phase)} | ${span.count} | ${span.exclusiveMs.toFixed(2)} |`,
        ),
    ] : []),
    ...(placements.length ? [
      "",
      "### Longest completed placements per take",
      "",
      "Rows rank outer placements by inclusive time. Exclusive time excludes nested placements. The longest exclusive placement can occur at any depth.",
      "Profile checkpoints on interruption cover only the observed prefix. Placement times overlap preparation.",
      "",
      "| Case | Verdict | Longest outer | Inclusive ms | Exclusive ms | Longest exclusive | Exclusive ms | Outer count | Total ms |",
      "|---|---|---|---:|---:|---|---:|---:|---:|",
      ...placements.slice(0, 20).map((row: IProfileRow): string => {
        const summary: IProfilePlacements = row.placements!;
        const longest: IProfilePlacement = summary.longest!;
        const exclusive: IProfilePlacement | undefined = summary.longestExclusive;
        const name: string = exclusive ? cell(exclusive.performer + "." + exclusive.act) : "n/a";
        return `| ${cell(row.id)} | ${row.status} | ${cell(longest.performer + "." + longest.act)} | ${longest.elapsedMs.toFixed(2)} | ${longest.exclusiveMs.toFixed(2)} | ${name} | ${exclusive?.exclusiveMs.toFixed(2) ?? "n/a"} | ${summary.count} | ${summary.elapsedMs.toFixed(2)} |`;
      }),
    ] : []),
    "",
    "### Scene checks",
    "",
    "Each timed take of a played scene is recorded again at the scene rate from its timed preparation, compared with the film take at every shared second, and judged by the scene checks. A take no check reads is admitted but unverified.",
    "",
    `${played.length} played takes, ${judged.length} with a completed timing. ` +
      ["passed", "unread", "failed", "timeout", "unjudged"]
        .map((verdict: string): string => `${verdict === "unread" ? "unverified without a reading" : verdict} ${verdicts.get(verdict) ?? 0}`)
        .join(", ") + ".",
    `${judged.reduce((sum: number, row: IProfileRow): number => sum + (row.check?.compared ?? 0), 0)} scene frames compared with film frames. ` +
      `${judged.filter((row: IProfileRow): boolean => (row.check?.mismatches ?? 0) > 0).length} takes differ. ` +
      `${judged.filter((row: IProfileRow): boolean => (row.check?.reprepared ?? 0) > 0).length} takes prepared again while sampling.`,
    "",
    ...failedChecks.map(([row, failure]: [IProfileRow, string]): string =>
      `- ${cell(row.id)} (${row.status}, ${row.check?.readers ?? 0} readers): ${cell(failure)}`),
    "",
    "### Alignment trials beyond final verification",
    "",
    `Plan items 35 and 36 allow one verifying trial per alignment. ${excess.length} cases exceed it.`,
    ...(excess.length === 0 ? [] : [
      "",
      "| Case | Verdict | Alignments | Trials | Excess |",
      "|---|---|---:|---:|---:|",
      ...excess.slice(0, 40).map((row: IProfileRow): string =>
        `| ${cell(row.id)} | ${row.status} | ${row.placements?.phases?.alignment?.count ?? 0} | ${row.placements?.phases?.alignmentTrial?.count ?? 0} | ${alignmentExcess(row)} |`),
    ]),
    ...(rows.some((row: IProfileRow): boolean => row.work !== undefined) ? [
      "",
      "### Requests evaluated again",
      "",
      `Classified requests computed more than once, less reported hits. ${repeated.length} work rows repeat.`,
      ...(unobservedBoundaries.length === 0 ? [] : [
        `Unobserved boundaries: ${unobservedBoundaries.map(cell).join(", ")}.`,
      ]),
      ...(repeated.length === 0 ? [] : [
        "",
        "| Case | Stage | Phase | Consumer | Operation | Calls | Unique | Unclassified | Hits | Again |",
        "|---|---|---|---|---|---:|---:|---:|---:|---:|",
        ...repeated.slice(0, 40).map(([row, count, again]: [IProfileRow, IProfileWorkCount, number]): string =>
          `| ${cell(row.id)} | ${count.stage} | ${count.phase} | ${cell(count.consumer)} | ${cell(count.operation)} | ${count.calls} | ${count.unique} | ${count.unclassified} | ${count.hits} | ${again} |`),
      ]),
    ] : []),
    "",
    "### Incomplete measurements",
    "",
    ...(emptyFiles.length === 0 ? [] : [
      `Empty shard files (${emptyFiles.length}): ${emptyFiles.map(cell).join(", ")}.`,
      "",
    ]),
    ...(parseErrors.length === 0 ? [] : [
      `Malformed shard lines (${parseErrors.length}):`,
      ...parseErrors.slice(0, 40).map((issue: string): string => `- ${cell(issue)}`),
      "",
    ]),
    ...(positions.size < total ? [
      `Missing inventory indices (zero-based) ${missingIndices(positions, total).join(", ")}.`,
      "",
    ] : []),
    ...rows.filter((row: IProfileRow): boolean => row.timing === null)
      .sort((a: IProfileRow, b: IProfileRow): number => b.elapsedMs - a.elapsedMs)
      .map(incomplete),
  ];
  return { status, lines };
}

/** Status and check transitions of one case between two reports. */
export interface IProfileTransitions {
  /** `before → after` status pairs, each with its case ids in inventory order. */
  status: Map<string, string[]>;
  /** `before → after` check verdict pairs of played takes, absent as `none`. */
  check: Map<string, string[]>;
  added: string[];
  removed: string[];
}

/**
 * Compare two reports case by case, never by totals: a fixed case can hide a
 * new failure of the same count.
 */
export function compareProfiles(before: readonly IProfileRow[], after: readonly IProfileRow[]): IProfileTransitions {
  const earlier: Map<string, IProfileRow> = new Map(before.map((row: IProfileRow): [string, IProfileRow] => [row.id, row]));
  const later: Set<string> = new Set(after.map((row: IProfileRow): string => row.id));
  const transitions: IProfileTransitions = { status: new Map(), check: new Map(), added: [], removed: [] };
  const note = (map: Map<string, string[]>, key: string, id: string): void => {
    const ids: string[] = map.get(key) ?? [];
    ids.push(id);
    map.set(key, ids);
  };
  for (const row of [...after].sort((a: IProfileRow, b: IProfileRow): number => a.index - b.index)) {
    const prior: IProfileRow | undefined = earlier.get(row.id);
    if (prior === undefined) {
      transitions.added.push(row.id);
      continue;
    }
    if (prior.status !== row.status) note(transitions.status, `${prior.status} → ${row.status}`, row.id);
    const was: string = prior.check?.verdict ?? "none";
    const is: string = row.check?.verdict ?? "none";
    if (row.played === true && was !== is) note(transitions.check, `${was} → ${is}`, row.id);
  }
  transitions.removed = before.filter((row: IProfileRow): boolean => !later.has(row.id)).map((row: IProfileRow): string => row.id);
  return transitions;
}

/** Report every transition with its case ids. */
export function describeTransitions(transitions: IProfileTransitions, previous: string): string[] {
  const list = (map: Map<string, string[]>): string[] => [...map]
    .sort(([a]: [string, string[]], [b]: [string, string[]]): number => a.localeCompare(b))
    .map(([pair, ids]: [string, string[]]): string => `- ${pair} (${ids.length}): ${ids.map(cell).join(", ")}`);
  return [
    "## Changes since the previous report",
    "",
    `Compared case by case with revision ${cell(previous)}.`,
    "",
    ...(transitions.status.size === 0 ? ["No case changed its status."] : list(transitions.status)),
    ...(transitions.check.size === 0 ? [] : ["", "Scene check verdicts:", ...list(transitions.check)]),
    ...(transitions.added.length === 0 ? [] : ["", `Added (${transitions.added.length}): ${transitions.added.map(cell).join(", ")}`]),
    ...(transitions.removed.length === 0 ? [] : ["", `Removed (${transitions.removed.length}): ${transitions.removed.map(cell).join(", ")}`]),
  ];
}