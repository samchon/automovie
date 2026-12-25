import type { IAutoMovieRasterLabelFont } from "@automovie/interface";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";

/**
 * Size, in font pixels, of the box one line of text is stamped in: the glyphs
 * with the space between them, and the padding around them.
 *
 * @param text The line as the font can draw it, or how many glyphs of the font's
 *   own width it has.
 */
export function measureRasterLabel(
  text: string | number,
  font: IAutoMovieRasterLabelFont = RASTER_LABEL_FONT,
): IRasterLabelExtent {
  let columns: number = 2 * font.padding - font.spacing;
  if (typeof text === "number")
    columns += text * (font.glyphWidth + font.spacing);
  else
    for (const character of text)
      columns += (font.widths?.[character] ?? font.glyphWidth) + font.spacing;
  return {
    columns,
    rows: font.glyphHeight + 2 * font.padding,
  };
}

interface IRasterLabelExtent {
  columns: number;
  rows: number;
}
