import type { IRasterLabelFont } from "./IRasterLabelFont";
import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";

/**
 * Size, in font pixels, of the box one line of text is stamped in: the glyphs
 * with the space between them, and the padding around them.
 *
 * @param characters How many characters the line has, in code points.
 */
export function measureRasterLabel(
  characters: number,
  font: IRasterLabelFont = RASTER_LABEL_FONT,
): IRasterLabelExtent {
  return {
    columns:
      characters * (font.glyphWidth + font.spacing) -
      font.spacing +
      2 * font.padding,
    rows: font.glyphHeight + 2 * font.padding,
  };
}

interface IRasterLabelExtent {
  columns: number;
  rows: number;
}
