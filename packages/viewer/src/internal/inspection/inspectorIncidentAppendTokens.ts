import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentAppendToken } from "./IInspectorIncidentAppendToken";

/** Append provenance tokens by published incident array. */
export const INSPECTOR_INCIDENT_APPEND_TOKENS: WeakMap<
  readonly IAutoMovieViewerInspectorScene.IIncident[],
  IInspectorIncidentAppendToken
> = new WeakMap();
