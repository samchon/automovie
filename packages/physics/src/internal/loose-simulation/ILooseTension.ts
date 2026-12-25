/** How far one cell of the rig is drawn where it is drawn farthest. */
export interface ILooseTension {
  /** Share by which it is longer there than without a pull. */
  readonly strain: number;

  /** The largest part of the cell in the mesh as it is now. */
  readonly cell: number;

  /**
   * Unit way of the greatest pull on the shape without strain: along both directions of a triangle, or along the
   * three axes of a volume. A piece of a cord has only one, so none is written.
   */
  readonly way: readonly number[];
}
