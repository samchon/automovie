import type { IAutoMovieRasterImage, IAutoMovieRasterPoint } from "@automovie/interface";
import { stampRasterLabelImplementation } from "./stampRasterLabelImplementation";

/**
 * Burn a caption into the picture using the built-in 3-by-5 font. The default
 * anchor is the top-left pixel. The same clamped rectangle as {@link labelBox}
 * is painted with an opaque background and light glyphs.
 */
export function stampRasterLabel(
  raster: IAutoMovieRasterImage,
  text: string,
  scale: number,
  at: IAutoMovieRasterPoint = { x: 0, y: 0 },
): void {
  stampRasterLabelImplementation(raster, text, scale, at);
}
