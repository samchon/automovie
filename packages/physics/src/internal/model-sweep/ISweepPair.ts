/** One moving solid and one obstacle, indexed in model and request order. */
export interface ISweepPair {
  readonly part: number;
  /** Null for all solids of a part whose shape changes on the way, since their number may change too. */
  readonly shape: number | null;
  readonly obstacle: number;
  /** Preserve physical overlap for a single-axis box pair on fallback. */
  readonly exact?: true;
}
