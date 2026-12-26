/** Where the points of sheets lie on the flat pieces that these state. A piece is what hangs together without a seam. */
export interface ILooseCharts {
  /** First entry of each point of the request, and at last the number of all. */
  readonly starts: Uint32Array;

  /** Number of the piece of each entry. */
  readonly pieces: Uint32Array;

  /** Metres along both axes of the piece, two for each entry. */
  readonly places: Float64Array;
}
