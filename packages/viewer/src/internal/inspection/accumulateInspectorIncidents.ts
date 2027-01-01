import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentAccumulator } from "./IInspectorIncidentAccumulator";
import { findingKey } from "./findingKey";

/**
 * Fold newly appended incidents into the accumulator. A replaced list (any
 * changed folded incident) clears the accumulator and folds every incident
 * again.
 */
export function accumulateInspectorIncidents(
  state: IInspectorIncidentAccumulator,
  incidents: readonly IAutoMovieViewerInspectorScene.IIncident[],
): void {
  const isPrefixExtension: boolean =
    state.count <= incidents.length &&
    (state.count === 0 ||
      (incidents[0] === state.first &&
        incidents[state.count - 1] === state.last &&
        state.items.every(
          (incident, index): boolean => incident === incidents[index],
        )));
  let startOrder: number = state.count;
  if (!isPrefixExtension) {
    state.groups.clear();
    state.items.length = 0;
    startOrder = 0;
  }
  for (let order: number = startOrder; order < incidents.length; ++order) {
    const incident: IAutoMovieViewerInspectorScene.IIncident = incidents[order]!;
    const first: IAutoMovieInspectionDiagnostics.IObservation =
      incident.kind === "first" ? incident.observation : incident.episode.first;
    const { finding } = first;
    const id: string = findingKey(finding);
    let entry: IInspectorIncidentAccumulator.IGroup | undefined =
      state.groups.get(id);
    if (entry === undefined) {
      entry = { id, finding, visits: [], opened: new Map() };
    } else {
      // A map keeps insertion order, so the finding reported last goes last.
      state.groups.delete(id);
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
    state.groups.set(id, entry);
    state.items.push(incident);
  }
  state.count = incidents.length;
  state.first = incidents[0];
  state.last =
    incidents.length > 0 ? incidents[incidents.length - 1] : undefined;
}
