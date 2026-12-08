/** How a raster is encoded as PNG. */
export interface IEncodeRasterPngOptions {
  /**
   * Keep the raster's straight alpha as an RGBA PNG; absent or false writes
   * RGB.
   */
  alpha?: boolean;

  /**
   * Optional RFC 1950 zlib compression level on Node hosts (0 = stored blocks,
   * 1 = Z_BEST_SPEED default). Ignored on browser hosts where
   * `CompressionStream("deflate")` uses its fixed level.
   */
  compressionLevel?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
}
