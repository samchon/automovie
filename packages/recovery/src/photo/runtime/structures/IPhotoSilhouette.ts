/**
 * The person's foreground probability over the detector's working image.
 *
 * Cell (c, r) covers the photo's columns c·scaleX to (c + 1)·scaleX and rows
 * r·scaleY to (r + 1)·scaleY at pixel edges. BlazePose predicts a 256 × 256
 * mask over its region and warps it bilinearly onto this grid, so a cell is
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
