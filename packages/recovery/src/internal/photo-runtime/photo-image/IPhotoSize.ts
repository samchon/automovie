/** Whole-pixel dimensions of an image. */
export interface IPhotoSize {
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
