import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

/**
 * The rows of the earlier and the current capture, read but never changed.
 */
export interface ICaptureRowSides {
  /**
   * The earlier capture rows, in plan order.
   */
  earlier: readonly IAutoMovieCaptureCellRecord[];

  /**
   * The current capture rows, in plan order.
   */
  current: readonly IAutoMovieCaptureCellRecord[];
}
