/**
 * A jointed body's record: its parts' uuids and its give, metres, with its pairs and
 * links as indices into the parts.
 */
export interface IJointedRecord {
  readonly parts: readonly string[];
  readonly exclusions: readonly (readonly [number, number])[];

  /** Pairs with a give of their own, metres. */
  readonly depths?: readonly (readonly [number, number, number])[];

  /** Parts that stand still to one another. */
  readonly links?: readonly (readonly number[])[];
  readonly give: number;
}
