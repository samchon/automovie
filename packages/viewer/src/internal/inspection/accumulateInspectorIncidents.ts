import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentAccumulator } from "./IInspectorIncidentAccumulator";
import type { IInspectorIncidentGroupState } from "./IInspectorIncidentGroupState";
import { findingKey } from "./findingKey";
import { inspectorIncidentIdentityOf } from "./inspectorIncidentIdentityOf";
import { readInspectorIncidentAppendSource } from "./readInspectorIncidentAppendSource";

/**
 * Fold newly appended incidents into the accumulator. Producer-marked appends
 * fold only the new suffix; an unmarked replaced list clears the accumulator
 * and folds every incident again.
 */
export function accumulateInspectorIncidents(
  state: IInspectorIncidentAccumulator,
  incidents: readonly IAutoMovieViewerInspectorScene.IIncident[],
): void {
  if (incidents === state.source && incidents.length === state.count) return;
  const proven: boolean =
    state.count > 0 && isProvenAppend(state.source, state.count, incidents);
  let isPrefixExtension: boolean = proven;
  if (!isPrefixExtension && state.count <= incidents.length) {
    if (state.count === 0) isPrefixExtension = true;
    else if (
      incidents[0] === state.first &&
      incidents[state.count - 1] === state.last
    )
      isPrefixExtension = state.items.every(
        (incident, index): boolean => incident === incidents[index],
      );
  }
  let startOrder: number = state.count;
  if (!isPrefixExtension) {
    state.groups.clear();
    state.items.length = 0;
    startOrder = 0;
  }
  let firstIncident: IAutoMovieViewerInspectorScene.IIncident | undefined =
    state.first;
  let lastIncident: IAutoMovieViewerInspectorScene.IIncident | undefined =
    state.last;
  for (let order: number = startOrder; order < incidents.length; ++order) {
    const incident: IAutoMovieViewerInspectorScene.IIncident = incidents[order]!;
    if (order === 0) firstIncident = incident;
    lastIncident = incident;
    const first: IAutoMovieInspectionDiagnostics.IObservation =
      incident.kind === "first" ? incident.observation : incident.episode.first;
    const { finding } = first;
    const id: string = findingKey(finding);
    let entry: IInspectorIncidentGroupState | undefined =
      state.groups.get(id);
    if (entry === undefined) {
      entry = { id, finding, visits: [], opened: new Map() };
    } else {
      // A map keeps insertion order, so the finding reported last goes last.
      state.groups.delete(id);
    }
    const identity: object = inspectorIncidentIdentityOf(first);
    const existing: number | undefined = entry.opened.get(identity);
    if (existing === undefined) {
      const slot: number = entry.visits.length;
      entry.visits.push({ order, incident });
      if (incident.kind === "first") entry.opened.set(identity, slot);
    } else {
      entry.visits[existing] = { order: entry.visits[existing]!.order, incident };
      if (incident.kind !== "first") entry.opened.delete(identity);
    }
    state.groups.set(id, entry);
    state.items.push(incident);
  }
  state.count = incidents.length;
  state.first = incidents.length === 0 ? undefined : firstIncident;
  state.last = incidents.length === 0 ? undefined : lastIncident;
  state.source = incidents;
}

function isProvenAppend(
  source: readonly IAutoMovieViewerInspectorScene.IIncident[] | undefined,
  count: number,
  incidents: readonly IAutoMovieViewerInspectorScene.IIncident[],
): boolean {
  if (source === undefined || incidents.length < count) return false;
  let cursor: readonly IAutoMovieViewerInspectorScene.IIncident[] | undefined =
    incidents;
  let steps: number = 0;
  while (cursor !== undefined && cursor !== source) {
    cursor = readInspectorIncidentAppendSource(cursor);
    ++steps;
    if (steps > count + 1) return false;
  }
  return cursor === source;
}
