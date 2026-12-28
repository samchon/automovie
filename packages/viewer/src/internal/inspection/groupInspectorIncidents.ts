import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";

/**
 * Gather reported incidents by finding, the finding reported last first and
 * each one's incidents newest first.
 *
 * A finding's first visit and the span that later closes over it are one
 * incident, told by the span once it is closed.
 *
 * @param incidents Every incident in the order reported.
 */
export function groupInspectorIncidents(
  incidents: readonly IAutoMovieViewerInspectorScene.IIncident[],
): IInspectorIncidentGroup[] {
  interface IAccumulated {
    readonly id: string;
    readonly finding: IAutoMovieInspectionDiagnostics.IFinding;
    readonly visits: IInspectorIncidentGroup.IVisit[];
    /** Reverse-order slot index in `visits` by opening observation identity. */
    readonly opened: Map<IAutoMovieInspectionDiagnostics.IObservation, number>;
  }
  const groups: Map<string, IAccumulated> = new Map();
  for (let order: number = 0; order < incidents.length; ++order) {
    const incident: IAutoMovieViewerInspectorScene.IIncident = incidents[order]!;
    const first: IAutoMovieInspectionDiagnostics.IObservation =
      incident.kind === "first" ? incident.observation : incident.episode.first;
    const { finding } = first;
    const id: string = findingKey(finding);
    let entry: IAccumulated | undefined = groups.get(id);
    if (entry === undefined) {
      entry = { id, finding, visits: [], opened: new Map() };
    } else {
      // A map keeps insertion order, so the finding reported last goes last.
      groups.delete(id);
    }
    const existing: number | undefined = entry.opened.get(first);
    if (existing === undefined) {
      const slot: number = entry.visits.length;
      entry.visits.push({ order, incident });
      if (incident.kind === "first") entry.opened.set(first, slot);
    } else {
      entry.visits[existing] = { order: entry.visits[existing]!.order, incident };
      if (incident.kind !== "first") entry.opened.delete(first);
    }
    groups.set(id, entry);
  }
  const result: IInspectorIncidentGroup[] = [];
  for (const { id, finding, visits } of groups.values()) {
    visits.reverse();
    result.push({ id, finding, visits });
  }
  result.reverse();
  return result;
}

/** Deterministic collision-free key for a finding without JSON serialization. */
function findingKey(finding: IAutoMovieInspectionDiagnostics.IFinding): string {
  let key: string = `${finding.check.length}:${finding.check}|${finding.key.length}:${finding.key}|`;
  key += finding.code === undefined ? "-" : `${finding.code.length}:${finding.code}`;
  key += `|${finding.paths.length}`;
  for (let i: number = 0; i < finding.paths.length; ++i) {
    const path: string = finding.paths[i]!;
    key += `|${path.length}:${path}`;
  }
  return key;
}
