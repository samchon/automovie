import type { IAutoMovieRasterLabelFont } from "@automovie/interface";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";

/**
 * A sheet caption's font scale for a cell height: one dot of the built-in font
 * per 90 cell pixels, at least one. Another font keeps that height of a letter as
 * near as whole dots allow.
 */
export function readRasterSheetScale(
  cellHeight: number,
  font: IAutoMovieRasterLabelFont = RASTER_LABEL_FONT,
): number {
  const scale: number = Math.max(1, Math.round(cellHeight / 90));
  return Math.max(
    1,
    Math.round((scale * RASTER_LABEL_FONT.glyphHeight) / font.glyphHeight),
  );
}
