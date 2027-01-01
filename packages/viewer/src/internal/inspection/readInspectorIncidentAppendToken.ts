import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentAppendToken } from "./IInspectorIncidentAppendToken";
import { INSPECTOR_INCIDENT_APPEND_TOKENS } from "./INSPECTOR_INCIDENT_APPEND_TOKENS";

/** The append provenance token of a published incident array, if any. */
export function readInspectorIncidentAppendToken(
  incidents: readonly IAutoMovieViewerInspectorScene.IIncident[],
): IInspectorIncidentAppendToken | undefined {
  return INSPECTOR_INCIDENT_APPEND_TOKENS.get(incidents);
}
