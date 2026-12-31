import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";
import { findingKey } from "./findingKey";

/** One finding and its accumulated incidents while incidents are folded in order. */
export interface IInspectorIncidentAccumulator {
  /** Number of incidents folded into this accumulator. */
  count: number;

  /** First incident of the folded prefix. */
  first: IAutoMovieViewerInspectorScene.IIncident | undefined;

  /** Last incident of the folded prefix. */
  last: IAutoMovieViewerInspectorScene.IIncident | undefined;

  /** Groups in the order their finding was reported last. */
  readonly groups: Map<string, IAccumulatedIncidentGroup>;

  /** Incidents folded into the current prefix, by report order. */
  readonly items: IAutoMovieViewerInspectorScene.IIncident[];
}

/** One finding's mutable visits and open first-visit slots. */
export interface IAccumulatedIncidentGroup {
  readonly id: string;
  readonly finding: IAutoMovieInspectionDiagnostics.IFinding;
  readonly visits: IInspectorIncidentGroup.IVisit[];
  /** Reverse-order slot index in `visits` by opening observation identity. */
  readonly opened: Map<IAutoMovieInspectionDiagnostics.IObservation, number>;
}

/** Create an empty accumulator for incidents in report order. */
export function createInspectorIncidentAccumulator(): IInspectorIncidentAccumulator {
  return {
    count: 0,
    first: undefined,
    last: undefined,
    groups: new Map(),
    items: [],
  };
}

/**
 * Fold newly appended incidents into the accumulator and return how many
 * incidents were folded. A replaced list (other first or last incident)
 * clears the accumulator and folds every incident again.
 */
export function accumulateInspectorIncidents(
  state: IInspectorIncidentAccumulator,
  incidents: readonly IAutoMovieViewerInspectorScene.IIncident[],
): number {
  const isPrefixExtension: boolean =
    state.count <= incidents.length &&
    (state.count === 0 ||
      (incidents[0] === state.first &&
        incidents[state.count - 1] === state.last &&
        (incidents.length !== state.count ||
          state.items.every(
            (incident, index): boolean => incident === incidents[index],
          ))));
  let startOrder: number = state.count;
  if (!isPrefixExtension) {
    state.groups.clear();
    state.items.length = 0;
    startOrder = 0;
  }
  let folded: number = 0;
  for (let order: number = startOrder; order < incidents.length; ++order) {
    const incident: IAutoMovieViewerInspectorScene.IIncident = incidents[order]!;
    const first: IAutoMovieInspectionDiagnostics.IObservation =
      incident.kind === "first" ? incident.observation : incident.episode.first;
    const { finding } = first;
    const id: string = findingKey(finding);
    let entry: IAccumulatedIncidentGroup | undefined = state.groups.get(id);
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
    ++folded;
  }
  state.count = incidents.length;
  state.first = incidents[0];
  state.last =
    incidents.length > 0 ? incidents[incidents.length - 1] : undefined;
  return folded;
}

/** Read the accumulated groups, the finding reported last first and visits newest first. */
export function readInspectorIncidentGroups(
  state: IInspectorIncidentAccumulator,
): IInspectorIncidentGroup[] {
  const result: IInspectorIncidentGroup[] = [];
  for (const { id, finding, visits } of [...state.groups.values()].reverse())
    result.push({ id, finding, visits: visits.slice().reverse() });
  return result;
}
