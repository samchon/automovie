import type { IAutoMovieRasterLabelFont } from "@automovie/interface";

import { GRAPHEMES } from "./GRAPHEMES";
import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { readRasterGrapheme } from "./readRasterGrapheme";

/** Each letter of the texts that the font spells by its code points instead of drawing it, once. */
export function listMissingLabelLetters(
  texts: Iterable<string>,
  font: IAutoMovieRasterLabelFont = RASTER_LABEL_FONT,
): string[] {
  const missing: Set<string> = new Set();
  for (const text of texts)
    for (const { segment } of GRAPHEMES.segment(text))
      if (readRasterGrapheme(segment, font) === null) missing.add(segment);
  return [...missing];
}
