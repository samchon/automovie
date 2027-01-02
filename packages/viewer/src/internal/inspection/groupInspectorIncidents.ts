import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";
import { accumulateInspectorIncidents } from "./accumulateInspectorIncidents";
import { createInspectorIncidentAccumulator } from "./createInspectorIncidentAccumulator";
import { readInspectorIncidentGroups } from "./readInspectorIncidentGroups";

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
  const state = createInspectorIncidentAccumulator();
  accumulateInspectorIncidents(state, incidents);
  return readInspectorIncidentGroups(state);
}
