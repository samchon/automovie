import type { IAutoMovieRasterLabelFont } from "@automovie/interface";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { measureRasterLabel } from "./measureRasterLabel";
import { readRasterSheetScale } from "./readRasterSheetScale";

/**
 * Height in pixels of the caption strip a sheet writes under a cell of the
 * given height, holding `lines` lines: one stamped label box, and a glyph row
 * with its spacing for each further line, at the sheet's font scale.
 */
export function measureRasterSheetCaption(
  cellHeight: number,
  lines: number,
  font: IAutoMovieRasterLabelFont = RASTER_LABEL_FONT,
): number {
  const pitch: number = font.glyphHeight + font.spacing;
  return (
    (measureRasterLabel(0, font).rows + (lines - 1) * pitch) *
    readRasterSheetScale(cellHeight, font)
  );
}
