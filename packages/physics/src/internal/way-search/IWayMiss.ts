/** How much is missing at the worst place of something that was tried. */
export interface IWayMiss {
  /** Place of the pair in the list of the search. */
  readonly index: number;
  /** Share of the interval. */
  readonly share: number;
  /** Metres below the gap, 0 when only the slack is missing. */
  readonly missing: number;
}
