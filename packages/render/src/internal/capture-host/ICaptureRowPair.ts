import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

/**
 * The sides shown on one comparison row and any reason they could not pair.
 */
export interface ICaptureRowPair {
  /**
   * The earlier still, if this entry represents one.
   */
  earlier: IAutoMovieCaptureCellRecord | null;

  /**
   * This capture's still, if this entry represents one.
   */
  current: IAutoMovieCaptureCellRecord | null;

  /**
   * Why a row with no counterpart stayed unmatched, if known.
   */
  cause?: string;
}
