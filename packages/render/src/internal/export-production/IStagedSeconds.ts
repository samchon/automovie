/** The seconds of a staged motion that matter to one body. */
export interface IStagedSeconds {
  /** Every second at which the law of its movement can change, with both ends of the interval. */
  readonly keys: readonly number[];

  /** Those of them at which it can jump. */
  readonly breaks: readonly number[];
}
