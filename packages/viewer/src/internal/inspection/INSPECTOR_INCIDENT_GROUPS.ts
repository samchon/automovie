import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";

/** The panel reads grouped visits without asking for a copy of the raw log. */
export const INSPECTOR_INCIDENT_GROUPS: IAutoMovieViewerInspectorReports.IKind<
  readonly IInspectorIncidentGroup[] | undefined
> = Object.freeze({ id: "automovie.incidentGroups", initial: undefined });
