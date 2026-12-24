/** Foreground probabilities on an even grid over the image an engine read. */
export interface IPhotoEngineMask {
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

  /** Row-major values from 0 to 1 in a buffer of their own, top row first. */
  probabilities: Float32Array<ArrayBuffer>;
}
