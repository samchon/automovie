/**
 * A subject's foreground probability over the part of the photo that its
 * detector read.
 *
 * Cell (c, r) covers the photo's columns left + c·scaleX to
 * left + (c + 1)·scaleX and rows top + r·scaleY to top + (r + 1)·scaleY at
 * pixel edges. A model can predict fewer cells than this grid holds:
 * BlazePose warps its 256 × 256 mask onto it bilinearly, so a cell is then
 * finer than the evidence behind it.
 */
export interface IPhotoSilhouette {
  /**
   * Cells per row.
   *
   * @type uint32
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Rows.
   *
   * @type uint32
   * @exclusiveMinimum 0
   */
  height: number;

  /** First photo column under the grid, 0 when absent. */
  left?: number;

  /** First photo row under the grid, 0 when absent. */
  top?: number;

  /**
   * Photo columns per cell.
   *
   * @minimum 1
   */
  scaleX: number;

  /**
   * Photo rows per cell.
   *
   * @minimum 1
   */
  scaleY: number;

  /**
   * Row-major probabilities, `width` × `height` values from 0 to 1, top row
   * first.
   */
  probabilities: Float32Array<ArrayBuffer>;
}
