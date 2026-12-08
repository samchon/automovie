/** One candidate corner for a draw legend, and the point it anchors at. */
export interface IDrawLegendCorner {
  /** The legend's left edge, in pixels. */
  left: number;

  /** The legend's top edge, in pixels. */
  top: number;

  /** The anchor's x, in pixels. */
  x: number;

  /** The anchor's y, in pixels. */
  y: number;
}
