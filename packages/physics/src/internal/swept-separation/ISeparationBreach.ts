/** Where a pair comes closest in an interval that does not keep its gap. */
export interface ISeparationBreach {
  /** Index of the pair in its set. */
  readonly pair: number;
  /** Film second. */
  readonly time: number;
  /** Separation at that second, metres. */
  readonly distance: number;
}
