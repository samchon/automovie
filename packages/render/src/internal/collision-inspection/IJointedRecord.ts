/**
 * A jointed body's record: its parts' uuids, its excluded pairs as indices into
 * them and its give, metres.
 */
export interface IJointedRecord {
  readonly parts: readonly string[];
  readonly exclusions: readonly (readonly [number, number])[];
  readonly give: number;
}
