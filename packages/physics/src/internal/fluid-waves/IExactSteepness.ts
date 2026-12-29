/** Exact dyadic accumulator for non-negative binary64 steepnesses near the unit fold threshold. */
export interface IExactSteepness {
  /** Add a non-negative finite binary64 steepness exactly. */
  add(value: number): void;

  /** Whether the exact dyadic sum has reached or exceeded `1`. */
  reachesOne(): boolean;

  /**
   * Conservative positive binary64 lower bound on `1 - exactSum` when `!reachesOne()`.
   * Always strictly positive and never exceeds the true dyadic deficit.
   */
  deficitDown(): number;
}
