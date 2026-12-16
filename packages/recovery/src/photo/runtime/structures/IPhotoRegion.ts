/**
 * A rectangle of whole pixels on the oriented photo.
 *
 * It covers columns `left` to `left + width - 1` and rows `top` to
 * `top + height - 1`, all inside the photo.
 */
export interface IPhotoRegion {
  /**
   * First column.
   *
   * @type uint32
   */
  left: number;

  /**
   * First row.
   *
   * @type uint32
   */
  top: number;

  /**
   * Columns.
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
}
