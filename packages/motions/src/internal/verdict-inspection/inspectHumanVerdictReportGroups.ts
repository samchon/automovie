import { AutoMovieCoreText } from "@automovie/core";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

import { HUMAN_VERDICT_BOUNDS } from "./HUMAN_VERDICT_BOUNDS";
import type { IHumanVerdictGroup } from "./IHumanVerdictGroup";
import type { IHumanVerdictInspectionPacket as Packet } from "./IHumanVerdictInspectionPacket";
import { humanVerdictFinding } from "./humanVerdictFinding";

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
export function inspectHumanVerdictReportGroups(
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
    for (const { bound, floored } of HUMAN_VERDICT_BOUNDS)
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
    if (
      single !== undefined &&
      (pair === undefined ||
      single <= Math.floor(pair / count))
    )
      return [performers[single]!.path];
    if (pair === undefined) return undefined;
    return [
      performers[Math.floor(pair / count)]!.path,
      performers[pair % count]!.path,
    ].sort(AutoMovieCoreText.compareCodeUnits);
  }
  // The groups in first-finding order, found by check then subject.
  const groups: IHumanVerdictGroup[] = [];
  const grouped: Map<string, Map<string, IHumanVerdictGroup>> = new Map();
  for (const finding of report.findings) {
    const named: readonly string[] | undefined = paths(finding.subject);
    if (named === undefined)
      throw new Error(
        `The verdict on ${finding.subject} names no performer or pair given.`,
      );
    let checked: Map<string, IHumanVerdictGroup> | undefined = grouped.get(
      finding.check,
    );
    if (checked === undefined) {
      checked = new Map();
      grouped.set(finding.check, checked);
    }
    const group: IHumanVerdictGroup | undefined = checked.get(finding.subject);
    if (group === undefined) {
      const created: IHumanVerdictGroup = {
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
    findings: groups.map(humanVerdictFinding),
    coverage,
  };
}
