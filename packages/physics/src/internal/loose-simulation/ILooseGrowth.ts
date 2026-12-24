/** Where all points and pieces of a request come from when the mesh of a part changes. */
export interface ILooseGrowth {
  /** Three earlier points for each point, by their numbers among all points. */
  readonly points: Uint32Array;

  /** Their weights, together 1. */
  readonly weights: Float64Array;

  /** Earlier piece of a cord from which each piece comes, by their numbers among all pieces. */
  readonly pieces: Uint32Array;
}
