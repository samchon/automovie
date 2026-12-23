/** The pixels of a decoded PNG file. */
export interface IPngTexels {
  /** Columns. */
  width: number;

  /** Rows. */
  height: number;

  /**
   * Straight-alpha RGBA rows from the top over the full range of the array:
   * bytes for a file of up to 8 bits a sample, 16-bit words for one of 16.
   */
  data: Uint8Array | Uint16Array;
}
