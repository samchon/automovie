/** How the section of one cell is cut. */
export interface IRoomSection {
  /** Metres that a place on the way lies below both surfaces there at least. */
  readonly height: number;

  /** Metres from its surface up to which anything is cut off. */
  readonly near: number;

  /** The height up to which the cells of edges and corners are cut, so that they keep to `near`. */
  readonly low: number;

  /** The width up to which a piece is dropped, metres. */
  readonly narrow: number;

  /** How many pieces were dropped. */
  lost: number;
}
