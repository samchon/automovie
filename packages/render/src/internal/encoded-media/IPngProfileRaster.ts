/**
 * A PNG role's raster before it is admitted, either side possibly missing.
 */
export interface IPngProfileRaster {
  /**
   * Width in pixels, if known.
   */
  width: number | undefined;

  /**
   * Height in pixels, if known.
   */
  height: number | undefined;
}
