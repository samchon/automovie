import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_INCIDENT_APPEND_SOURCES } from "./inspectorIncidentAppendSources";

/** Record that a published incident array appends to an earlier array. */
export function recordInspectorIncidentAppend(
  next: readonly IAutoMovieViewerInspectorScene.IIncident[],
  previous: readonly IAutoMovieViewerInspectorScene.IIncident[],
): void {
  INSPECTOR_INCIDENT_APPEND_SOURCES.set(next, previous);
}
