/** The candidate that ends an interval first, on the clock of that interval. */
export interface IEarliestImpact<Impact> {
  /** End of the part before any impact, the asked end where there is none. */
  readonly end: number;

  /** What the first candidate at that time answered, or `null` where none meets. */
  readonly impact: Impact | null;

  /** Number of that candidate, or `null`. */
  readonly index: number | null;
}
