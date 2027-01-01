import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentAccumulator } from "./IInspectorIncidentAccumulator";
import type { IInspectorIncidentAppendToken } from "./IInspectorIncidentAppendToken";
import { appendInspectorIncident } from "./appendInspectorIncident";
import { readInspectorIncidentAppendToken } from "./readInspectorIncidentAppendToken";

/**
 * Fold newly appended incidents into the accumulator. Producer-marked appends
 * fold only the new suffix; an unmarked replaced list clears the accumulator
 * and folds every incident again.
 */
export function accumulateInspectorIncidents(
  state: IInspectorIncidentAccumulator,
  incidents: readonly IAutoMovieViewerInspectorScene.IIncident[],
): void {
  if (
    incidents === state.source &&
    state.sourceToken !== undefined &&
    incidents.length === state.count
  )
    return;
  const token: IInspectorIncidentAppendToken | undefined =
    readInspectorIncidentAppendToken(incidents);
  const proven: boolean =
    state.count > 0 &&
    token !== undefined &&
    state.sourceToken !== undefined &&
    isTokenDescendant(token, state.sourceToken) &&
    incidents.length >= state.count;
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
    appendInspectorIncident(state.groups, incident, order);
    state.items.push(incident);
  }
  state.count = incidents.length;
  state.first = incidents.length === 0 ? undefined : firstIncident;
  state.last = incidents.length === 0 ? undefined : lastIncident;
  state.source = incidents;
  state.sourceToken = token;
}

function isTokenDescendant(
  token: IInspectorIncidentAppendToken,
  ancestor: IInspectorIncidentAppendToken,
): boolean {
  if (token.depth < ancestor.depth) return false;
  let cursor: IInspectorIncidentAppendToken | undefined = token;
  while (cursor !== undefined && cursor.depth > ancestor.depth)
    cursor = cursor.previous;
  return cursor === ancestor;
}
