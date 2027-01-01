/** Lightweight append provenance token for one published incident array. */
export interface IInspectorIncidentAppendToken {
  /** Distinct opening identities in a page snapshot, when known. */
  readonly visits?: number;
  readonly previous: IInspectorIncidentAppendToken | undefined;
  readonly depth: number;
}
