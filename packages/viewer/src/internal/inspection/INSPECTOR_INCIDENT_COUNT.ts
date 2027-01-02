import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";

/** A page can answer the heading without publishing the full incident history. */
export const INSPECTOR_INCIDENT_COUNT: IAutoMovieViewerInspectorReports.IKind<number | undefined> =
  Object.freeze({ id: "automovie.incidentCount", initial: undefined });
