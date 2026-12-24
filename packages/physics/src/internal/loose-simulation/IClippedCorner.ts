/** A corner of a face that is cut, with the edges before and behind it. */
export interface IClippedCorner {
  /** Metres in the world. */
  readonly place: readonly [number, number, number];

  /** Number of the corner in its solid, or -1 when an edge of the other face made it. */
  readonly corner: number;

  /** Number of the edge that ends in it. */
  readonly before: number;

  /** Number of the edge that begins in it. */
  readonly behind: number;
}
