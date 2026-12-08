/** How a raster is encoded as PNG. */
export interface IEncodeRasterPngOptions {
  /**
   * Keep the raster's straight alpha as an RGBA PNG; absent or false writes
   * RGB.
   */
  alpha?: boolean;
}
