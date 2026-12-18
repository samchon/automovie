/** One RGBA level of a cutout image. */
export interface ICoverageMipmap {
  /** Four bytes per texel, row major. */
  data: Uint8Array;

  /** Columns, texels. */
  width: number;

  /** Rows, texels. */
  height: number;
}
