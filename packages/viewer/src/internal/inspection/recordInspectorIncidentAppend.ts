import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentAppendToken } from "./IInspectorIncidentAppendToken";
import { INSPECTOR_INCIDENT_APPEND_TOKENS } from "./inspectorIncidentAppendTokens";
import { readInspectorIncidentAppendToken } from "./readInspectorIncidentAppendToken";

/** Record lightweight provenance for a published incident array appended to an earlier one. */
export function recordInspectorIncidentAppend(
  next: readonly IAutoMovieViewerInspectorScene.IIncident[],
  previous: readonly IAutoMovieViewerInspectorScene.IIncident[],
): void {
  const previousToken: IInspectorIncidentAppendToken | undefined =
    readInspectorIncidentAppendToken(previous);
  const token: IInspectorIncidentAppendToken = {
    previous: previousToken,
    depth: (previousToken?.depth ?? 0) + 1,
  };
  INSPECTOR_INCIDENT_APPEND_TOKENS.set(next, token);
}
