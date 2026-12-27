/**
 * Callable measurement of two pixel residuals for each paired original-image
 * observation.
 */

export namespace IAutoMovieRecoveryEpipolarErrorsMeasurement {
  /**
   * Result of the operation: Apply the row-major fundamental matrix and its
   * transpose to the matched homogeneous pixels.
   */
  export type IResult = (IResultItem | null)[];

  /** One element of `IResult`. */
  export interface IResultItem {
    /**
     * Incidence divided by the joint epipolar normal norm, signed and expressed
     * in pixels.
     */
    signedSampsonPx: number;
    /**
     * Mean of the two absolute point-to-epipolar-line distances in the original
     * image pixels.
     */
    symmetricPointLinePx: number;
  }
}
