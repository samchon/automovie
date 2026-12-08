import type {
  IAutoMovieRasterImage,
  IAutoMovieRasterPoint,
} from "@automovie/interface";

import type { AutoMovieRenderPicture } from "../../picture/AutoMovieRenderPicture";

/**
 * Measure the label's paint box in pixels before stamping it. The supplied
 * anchor is rounded, then moved left or up to fit the raster. Scale is a
 * positive safe integer glyph pixel size.
 */
export function readRasterLabelBox(
  raster: Pick<IAutoMovieRasterImage, "width" | "height">,
  text: string,
  scale: number,
  at: IAutoMovieRasterPoint,
): AutoMovieRenderPicture.ILabelBox {
  if (scale <= 0) throw new Error("Label scale must be a positive integer");
  const width: number = Math.min(
    raster.width,
    scale * (4 * [...text.toLowerCase()].length + 3),
  );
  const height: number = Math.min(raster.height, 9 * scale);
  return {
    left: Math.max(0, Math.min(Math.round(at.x), raster.width - width)),
    top: Math.max(0, Math.min(Math.round(at.y), raster.height - height)),
    width,
    height,
  };
}
