/** The `kind: "strides"` variant of `Rising`. */
export interface IHumanRidePostingRisingStrides {
  /**
   * Between the instants of a cue track.
   */
  kind: "strides";

  /**
   * The cue track's name.
   */
  cue: string;

  /**
   * Its instants, film seconds, sorted.
   */
  strides: readonly number[];
}
