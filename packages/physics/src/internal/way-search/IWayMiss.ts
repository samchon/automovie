/** A pair that is nearer than its gap at one second. */
export interface IWayMiss {
  /** Place of the pair in the list of the search. */
  readonly index: number;
  /** Place of the second in the list of the search. */
  readonly at: number;
  /** Metres below the gap. */
  readonly missing: number;
}
