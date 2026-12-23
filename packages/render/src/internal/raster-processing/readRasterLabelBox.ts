import type {
  IAutoMovieRasterImage,
  IAutoMovieRasterPoint,
} from "@automovie/interface";

import type { AutoMovieRenderPicture } from "../../picture/AutoMovieRenderPicture";
import type { IRasterLabelFont } from "./IRasterLabelFont";
import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { measureRasterLabel } from "./measureRasterLabel";
import { spellRasterLabel } from "./spellRasterLabel";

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
  font: IRasterLabelFont = RASTER_LABEL_FONT,
): AutoMovieRenderPicture.ILabelBox {
  if (scale <= 0) throw new Error("Label scale must be a positive integer");
  const extent: ReturnType<typeof measureRasterLabel> = measureRasterLabel(
    spellRasterLabel(text, font).length,
    font,
  );
  const width: number = Math.min(raster.width, scale * extent.columns);
  const height: number = Math.min(raster.height, scale * extent.rows);
  const left: number = Math.max(
    0,
    Math.min(Math.round(at.x), raster.width - width),
  );
  const top: number = Math.max(
    0,
    Math.min(Math.round(at.y), raster.height - height),
  );
  const padding: number = scale * font.padding;
  return {
    left,
    top,
    width,
    height,
    glyphs: {
      left: left + padding,
      top: top + padding,
      width: Math.max(0, width - 2 * padding),
      height: Math.max(0, height - 2 * padding),
    },
  };
}
