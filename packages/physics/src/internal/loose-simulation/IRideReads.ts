/** The states of a body that are asked for one piece of its ride. */
export interface IRideReads {
  readonly first: Float64Array;
  readonly last: Float64Array;

  /** Read in the middle of the piece, where it is asked. */
  middle(): Float64Array;
}
