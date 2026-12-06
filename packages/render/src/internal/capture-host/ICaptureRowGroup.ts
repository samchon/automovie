import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

/**
 * Every row from both captures at one matching key.
 */
export interface ICaptureRowGroup {
  /**
   * The earlier capture rows, in plan order.
   */
  earlier: IAutoMovieCaptureCellRecord[];

  /**
   * The current capture rows, in plan order.
   */
  current: IAutoMovieCaptureCellRecord[];
}
