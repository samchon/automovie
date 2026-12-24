/** A morph weight of one drawn piece that takes the value of another piece's. */
export interface IFollowedMorphWeight {
  /** The weights of the piece that a writer sets. */
  readonly from: readonly number[];

  /** The target's index in `from`. */
  readonly at: number;

  /** The target's index in the following piece's weights. */
  readonly to: number;
}
