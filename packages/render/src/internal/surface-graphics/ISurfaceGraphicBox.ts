/** A rectangle in face fractions from the face's top-left corner. */
export interface ISurfaceGraphicBox {
  /** The left edge, rightward from the face's left edge. */
  x: number;

  /** The top edge, downward from the face's top edge. */
  y: number;

  /** The width, as a fraction of the face width. */
  width: number;

  /** The height, as a fraction of the face depth. */
  height: number;
}
