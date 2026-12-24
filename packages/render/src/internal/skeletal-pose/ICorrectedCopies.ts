/** One drawn piece's copies of the vertices a skin's correctives can change. */
export interface ICorrectedCopies {
  /** The copies, in the piece's own vertex order. */
  readonly local: Int32Array;

  /** The source mesh vertex each copy draws. */
  readonly vertices: Int32Array;

  /** That vertex's place in the list of vertices the correctives reach. */
  readonly entries: Int32Array;

  /** The first copy. */
  readonly low: number;

  /** The last copy. */
  readonly high: number;
}
