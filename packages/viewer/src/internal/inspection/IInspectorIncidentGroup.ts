import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/** One finding and every separate time it was reported. */
export interface IInspectorIncidentGroup {
  /** The finding's identity as text. */
  readonly id: string;

  /** The finding as reported last. */
  readonly finding: IAutoMovieInspectionDiagnostics.IFinding;

  /** Its incidents, newest first. */
  readonly visits: IInspectorIncidentGroup.IVisit[];
}

/** What a group of incidents holds. */
export namespace IInspectorIncidentGroup {
  /** One separate time a finding was reported. */
  export interface IVisit {
    /** Its place among all incidents reported, which never changes. */
    readonly order: number;

    /** The span, or the first visit of one still open. */
    readonly incident: IAutoMovieViewerInspectorScene.IIncident;
  }
}
