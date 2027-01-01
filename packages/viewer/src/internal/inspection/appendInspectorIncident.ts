import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroupState } from "./IInspectorIncidentGroupState";
import { findingKey } from "./findingKey";
import { inspectorIncidentIdentityOf } from "./inspectorIncidentIdentityOf";

/** Fold one reported observation or corrected span into the newest group. */
export function appendInspectorIncident(
  groups: Map<string, IInspectorIncidentGroupState>,
  incident: IAutoMovieViewerInspectorScene.IIncident,
  order: number,
): void {
  const first: IAutoMovieInspectionDiagnostics.IObservation =
    incident.kind === "first" ? incident.observation : incident.episode.first;
  const { finding } = first;
  const id: string = findingKey(finding);
  let entry: IInspectorIncidentGroupState | undefined =
    groups.get(id);
  if (entry === undefined) {
    entry = { id, finding, visits: [], opened: new Map() };
  } else {
    // A map keeps insertion order, so the finding reported last goes last.
    groups.delete(id);
    entry.finding = finding;
    delete entry.snapshot;
  }
  const identity: object = inspectorIncidentIdentityOf(first);
  const existing: number | undefined = entry.opened.get(identity);
  if (existing === undefined) {
    const slot: number = entry.visits.length;
    entry.visits.push({ order, incident });
    entry.opened.set(identity, slot);
  } else {
    entry.visits[existing] = { order: entry.visits[existing]!.order, incident };
  }
  groups.set(id, entry);
}
