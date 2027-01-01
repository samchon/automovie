import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";

/** One finding's mutable visits and open first-visit slots while folding. */
export interface IInspectorIncidentGroupState {
  readonly id: string;
  readonly finding: IAutoMovieInspectionDiagnostics.IFinding;
  readonly visits: IInspectorIncidentGroup.IVisit[];
  /** Reverse-order slot index in `visits` by opening grouping identity. */
  readonly opened: Map<object, number>;
}
