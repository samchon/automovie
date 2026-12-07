/** The best capture sheet grid found so far. */
export interface ICaptureLayoutGrid {
  /** The sheet's columns. */
  columns: number;

  /** The sheet's rows. */
  rows: number;

  /** The scale applied to each frame. */
  scale: number;

  /** The cell height in pixels. */
  cell: number;
}
