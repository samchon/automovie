import type {
  IAutoMovieRecoveryCameraChartCreation,
} from "./IAutoMovieRecoveryCameraChartCreation";

/** Callable preflight for an ordered calibrated resident camera pair. */

export namespace IAutoMovieRecoveryCameraPairAdmission {
  /**
   * Result of the operation: Admit exactly two fixed RGB8 views with unique
   * IDs, valid source and chart metadata, and the supplied seed policy and work
   * limits.
   */
  export interface IResult {
    /**
     * Two admitted pinhole matrices and analytic inverses in original pair
     * order.
     */
    charts: [
      IAutoMovieRecoveryCameraChartCreation.IResult,
      IAutoMovieRecoveryCameraChartCreation.IResult,
    ];

    /** Total original pixel count admitted for the two resident rasters. */
    pixels: number;
  }
}
