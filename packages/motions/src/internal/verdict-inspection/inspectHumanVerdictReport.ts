import { AutoMovieEngineText } from "@automovie/engine";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

import type { IHumanVerdictInspectionPacket as Packet } from "./IHumanVerdictInspectionPacket";

/** Place physical findings on the film clock before grouping them. */
export function inspectHumanVerdictReport(
  report: IAutoMovieMotionHumanVerdicts.IReport,
  performers: readonly IAutoMovieMotionHumanVerdicts.IPerformer[],
  start: number = 0,
): Packet {
  return inspectReport(
    start === 0
      ? report
      : {
          ...report,
          findings: report.findings.map(
            (
              finding: IAutoMovieMotionHumanVerdicts.IFinding,
            ): IAutoMovieMotionHumanVerdicts.IFinding =>
              finding.check === "timing"
                ? finding
                : { ...finding, time: finding.time - start },
          ),
        },
    performers,
  );
}

/**
 * The bounds one performer is read on, in report order, and whether a performer
 * the floor does not carry is not read on it.
 */
const BOUNDS: readonly { bound: string; floored: boolean }[] = [
  { bound: "tangle", floored: false },
  { bound: "floor", floored: true },
  { bound: "slip", floored: true },
  { bound: "lift", floored: true },
  { bound: "jump", floored: false },
  { bound: "reversal", floored: false },
  { bound: "speed", floored: false },
  { bound: "balance", floored: true },
  { bound: "skate", floored: true },
  { bound: "loose", floored: true },
  { bound: "afloat", floored: true },
  { bound: "statics", floored: true },
  { bound: "range", floored: false },
  { bound: "unloaded", floored: true },
  { bound: "turn", floored: false },
  { bound: "timing", floored: false },
];

/**
 * Each bound's unit, as its audit owner reads it.
 */
const UNITS: Readonly<Record<string, string>> = {
  tangle: "m",
  floor: "m",
  slip: "m",
  lift: "m",
  jump: "m",
  reversal: "m",
  speed: "m/s",
  balance: "m",
  skate: "m/s",
  loose: "m/s",
  afloat: "m",
  statics: "m",
  range: "deg",
  unloaded: "deg",
  turn: "deg",
  partner: "m",
  timing: "faults",
};

/**
 * Map a verdict report to shared findings and coverage.
 *
 * Each performer is covered on its sixteen bounds, a pair on `partner`; the
 * nine bounds the floor does not carry are `excluded` for a performer who swims
 * or climbs a ladder.
 * Parameter report: The report.
 * Parameter performers: The report's performers in its order.
 * Returns: The findings and the coverage rows of one inspection packet.
 * When a finding names a performer or a pair not given.
 */
function inspectReport(
  report: IAutoMovieMotionHumanVerdicts.IReport,
  performers: readonly IAutoMovieMotionHumanVerdicts.IPerformer[],
): Packet {
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  // Each subject and pair key by the first performer, or pair, it names in
  // report order; a pair by its first index times the count plus its second.
  const count: number = performers.length;
  const singles: Map<string, number> = new Map();
  const pairs: Map<string, number> = new Map();
  for (let i: number = 0; i < performers.length; i++) {
    const person: IAutoMovieMotionHumanVerdicts.IPerformer = performers[i]!;
    if (!singles.has(person.subject)) singles.set(person.subject, i);
    for (const { bound, floored } of BOUNDS)
      coverage.push(
        person.airborne && floored
          ? {
              check: `human-${bound}`,
              key: person.subject,
              required: false,
              success: false,
              type: "excluded",
              reason: `The ${bound} bound reads a body the floor carries, and this performer swims or climbs a ladder.`,
            }
          : {
              check: `human-${bound}`,
              key: person.subject,
              required: true,
              success: true,
            },
      );
    for (let j: number = i + 1; j < performers.length; j++) {
      const other: IAutoMovieMotionHumanVerdicts.IPerformer = performers[j]!;
      const key: string = `${person.subject}+${other.subject}`;
      if (!pairs.has(key)) pairs.set(key, i * count + j);
      coverage.push({
        check: "human-partner",
        key,
        required: true,
        success: true,
      });
    }
  }

  // The performers a finding names: one, or the two of a pair in their order;
  // where a subject names both, the one met first in report order, a performer
  // before the pairs it opens.
  function paths(subject: string): readonly string[] | undefined {
    const single: number | undefined = singles.get(subject);
    const pair: number | undefined = pairs.get(subject);
    if (single !== undefined && (pair === undefined || single <= Math.floor(pair / count)))
      return [performers[single]!.path];
    if (pair === undefined) return undefined;
    return [
      performers[Math.floor(pair / count)]!.path,
      performers[pair % count]!.path,
    ].sort(AutoMovieEngineText.compareCodeUnits);
  }
  // The groups in first-finding order, found by check then subject.
  const groups: IGroup[] = [];
  const grouped: Map<string, Map<string, IGroup>> = new Map();
  for (const finding of report.findings) {
    const named: readonly string[] | undefined = paths(finding.subject);
    if (named === undefined)
      throw new Error(
        `The verdict on ${finding.subject} names no performer or pair given.`,
      );
    let checked: Map<string, IGroup> | undefined = grouped.get(finding.check);
    if (checked === undefined) {
      checked = new Map();
      grouped.set(finding.check, checked);
    }
    const group: IGroup | undefined = checked.get(finding.subject);
    if (group === undefined) {
      const created: IGroup = {
        paths: named,
        worst: finding,
        faults: finding.check === "timing" ? [finding.where] : [],
      };
      groups.push(created);
      checked.set(finding.subject, created);
    } else if (finding.check === "timing") group.faults.push(finding.where);
    else if (
      finding.value > group.worst.value ||
      (finding.value === group.worst.value &&
        finding.time < group.worst.time)
    )
      group.worst = finding;
  }
  return {
    findings: groups.map(toFinding),
    coverage,
  };
}

/**
 * One collapsed bound as a finding of the shared type.
 */
function toFinding(group: IGroup): IAutoMovieInspectionDiagnostics.IFinding {
  const { worst } = group;
  const timing: boolean = worst.check === "timing";
  const unit: string = UNITS[worst.check]!;
  const rank: number = timing ? group.faults.length : worst.value;
  return {
    check: `human-${worst.check}`,
    key: worst.subject,
    code: `${worst.check}-${timing ? "faulty" : "exceeded"}`,
    paths: group.paths,
    category: "error",
    confidence: "confirmed",
    message: timing
      ? `${worst.subject} timing: ${group.faults.join("; ")}`
      : `${worst.subject}${place(worst)} ${worst.check} ${reading(worst.value, unit)} over ${reading(worst.limit, unit)} at ${worst.time.toFixed(3)} s (${worst.where})`,
    witness: {
      // A non-finite angle reads infinitely out of range; a rank is finite.
      rank: rank === Infinity ? Number.MAX_VALUE : rank,
      measurements: timing
        ? [{ name: "faults", value: rank, unit }]
        : [
            {
              name: worst.check,
              value: worst.value === Infinity ? "Infinity" : worst.value,
              limit: worst.limit,
              unit,
            },
            { name: "seconds", value: worst.time, unit: "s" },
          ],
    },
  };
}

/**
 * The action a finding lies in, as its message names it.
 */
function place(finding: IAutoMovieMotionHumanVerdicts.IFinding): string {
  return finding.act === "" ? "" : `.${finding.act}#${finding.instance}`;
}

/**
 * A reading with its unit, metres in millimetres.
 */
function reading(value: number, unit: string): string {
  return unit === "m"
    ? `${(value * 1000).toFixed(1)} mm`
    : `${value === Infinity ? "infinite" : value.toFixed(3)} ${unit}`;
}

/**
 * The readings of one bound of one performer or pair, collapsed to one.
 */
interface IGroup {
  /**
   * The paths the finding names.
   */
  paths: readonly string[];

  /**
   * The worst reading, or the first of the faults' reading for `timing`.
   */
  worst: IAutoMovieMotionHumanVerdicts.IFinding;

  /**
   * The faults of a `timing` bound; empty for every other.
   */
  faults: string[];
}
