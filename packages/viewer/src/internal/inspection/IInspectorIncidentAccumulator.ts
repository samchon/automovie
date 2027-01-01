import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";

/** One finding and its accumulated incidents while incidents are folded in order. */
export interface IInspectorIncidentAccumulator {
  /** Number of incidents folded into this accumulator. */
  count: number;

  /** First incident of the folded prefix. */
  first: IAutoMovieViewerInspectorScene.IIncident | undefined;

  /** Last incident of the folded prefix. */
  last: IAutoMovieViewerInspectorScene.IIncident | undefined;

  /** Groups in the order their finding was reported last. */
  readonly groups: Map<string, IInspectorIncidentAccumulator.IGroup>;

  /** Incidents folded into the current prefix, by report order. */
  readonly items: IAutoMovieViewerInspectorScene.IIncident[];
}

/** What an accumulator holds for one finding. */
export namespace IInspectorIncidentAccumulator {
  /** One finding's mutable visits and open first-visit slots. */
  export interface IGroup {
    readonly id: string;
    readonly finding: IAutoMovieInspectionDiagnostics.IFinding;
    readonly visits: IInspectorIncidentGroup.IVisit[];
    /** Reverse-order slot index in `visits` by opening observation identity. */
    readonly opened: Map<IAutoMovieInspectionDiagnostics.IObservation, number>;
  }
}
