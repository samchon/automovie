import type { IAutoMovieRasterLabelFont } from "@automovie/interface";

import { RASTER_LABEL_GLYPHS } from "./RASTER_LABEL_GLYPHS";

/** The font of every label, legend and sheet caption for which an author supplies none. */
export const RASTER_LABEL_FONT: IAutoMovieRasterLabelFont = {
  glyphWidth: 3,
  glyphHeight: 5,
  spacing: 1,
  padding: 2,
  glyphs: RASTER_LABEL_GLYPHS,
};
