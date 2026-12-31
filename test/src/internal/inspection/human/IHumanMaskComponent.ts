/** One connected island or hole in the native mask. */
export interface IHumanMaskComponent {
  /** Leftmost occupied column, counted from zero. */
  readonly x: number;
  /** Topmost occupied row, counted from zero. */
  readonly y: number;
  /** Column span in pixels, including both extremes. */
  readonly width: number;
  /** Row span in pixels, including both extremes. */
  readonly height: number;
  /** Number of pixels carrying the component's label. */
  readonly area: number;
  /** Whether any component pixel lies on the raster boundary. */
  readonly touchesEdge: boolean;
}
