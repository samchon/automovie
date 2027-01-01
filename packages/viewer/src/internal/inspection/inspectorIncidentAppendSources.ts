import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/** Previous incident array from which each producer-published array was appended. */
export const INSPECTOR_INCIDENT_APPEND_SOURCES: WeakMap<
  readonly IAutoMovieViewerInspectorScene.IIncident[],
  readonly IAutoMovieViewerInspectorScene.IIncident[]
> = new WeakMap();
