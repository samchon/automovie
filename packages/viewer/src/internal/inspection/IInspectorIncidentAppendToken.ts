/** Lightweight append provenance token for one published incident array. */
export interface IInspectorIncidentAppendToken {
  readonly previous: IInspectorIncidentAppendToken | undefined;
  readonly depth: number;
}
