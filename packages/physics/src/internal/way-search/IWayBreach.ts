/** The deepest instant of a run of instants in which a pair misses what is asked of it. */
export interface IWayBreach {
  /** Place of the pair in the list of the search. */
  readonly index: number;
  /** Share of the interval. */
  readonly share: number;
  /** Metres beyond the gap and what is asked beside it, below 0. */
  readonly excess: number;
}
