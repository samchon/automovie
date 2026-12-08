/**
 * Axis-aligned interval in normalized delivery coordinates.
 */
export interface ICameraPixelRectangle {
  /**
   * Left, bottom, right and top coordinates, respectively.
   */
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}
