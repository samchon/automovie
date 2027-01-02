import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";

/** One finding's mutable visits and opening identities while folding. */
export interface IInspectorIncidentGroupState {
  readonly id: string;
  finding: IAutoMovieInspectionDiagnostics.IFinding;
  readonly visits: IInspectorIncidentGroup.IVisit[];
  /** Immutable projection until another incident changes this group. */
  snapshot?: IInspectorIncidentGroup;
  /** Visit slot by opening identity, including revised closures. */
  readonly opened: Map<object, number>;
}
