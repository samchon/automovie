import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentAppendToken } from "./IInspectorIncidentAppendToken";
import type { IInspectorIncidentGroupState } from "./IInspectorIncidentGroupState";

/** One finding and its accumulated incidents while incidents are folded in order. */
export interface IInspectorIncidentAccumulator {
  /** Number of incidents folded into this accumulator. */
  count: number;

  /** First incident of the folded prefix. */
  first: IAutoMovieViewerInspectorScene.IIncident | undefined;

  /** Last incident of the folded prefix. */
  last: IAutoMovieViewerInspectorScene.IIncident | undefined;

  /** Last incident array folded, used to recognize producer appends. */
  source: readonly IAutoMovieViewerInspectorScene.IIncident[] | undefined;

  /** Lightweight append token of the last folded array, when producer-marked. */
  sourceToken: IInspectorIncidentAppendToken | undefined;

  /** Groups in the order their finding was reported last. */
  readonly groups: Map<string, IInspectorIncidentGroupState>;

  /** Incidents folded into the current prefix, by report order. */
  readonly items: IAutoMovieViewerInspectorScene.IIncident[];
}
