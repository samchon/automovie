/**
 * Independent positive ratios for editing saved image-loft geometry.
 * Width and depth scale about the X/Z frame origin, and height scales about the
 * first saved Y endpoint.
 */
export interface IAutoMovieRecoveryDimensionScales {
  /**
   * Positive X factor, applied about the supplied X origin.
   *
   * @exclusiveMinimum 0
   */
  widthScale: number;

  /**
   * Positive Z factor, applied about the supplied Z origin.
   *
   * @exclusiveMinimum 0
   */
  depthScale: number;

  /**
   * Positive Y factor, applied about the lower endpoint of the first
   * saved span.
   *
   * @exclusiveMinimum 0
   */
  heightScale: number;
}
