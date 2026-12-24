import type { IRasterLabelFont } from "./IRasterLabelFont";
import { RASTER_LABEL_GLYPHS } from "./RASTER_LABEL_GLYPHS";

/** The font of every label, legend and sheet caption burned into a picture. */
export const RASTER_LABEL_FONT: IRasterLabelFont = {
  glyphWidth: 3,
  glyphHeight: 5,
  spacing: 1,
  padding: 2,
  glyphs: RASTER_LABEL_GLYPHS,
};
