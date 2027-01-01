import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_INCIDENT_APPEND_SOURCES } from "./inspectorIncidentAppendSources";

/** The array an incident array was appended from, or undefined for a fresh list. */
export function readInspectorIncidentAppendSource(
  incidents: readonly IAutoMovieViewerInspectorScene.IIncident[],
): readonly IAutoMovieViewerInspectorScene.IIncident[] | undefined {
  return INSPECTOR_INCIDENT_APPEND_SOURCES.get(incidents);
}
