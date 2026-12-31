import type { IAutoMovieRasterLabelFont } from "@automovie/interface";

import { GRAPHEMES } from "./GRAPHEMES";
import { readRasterGrapheme } from "./readRasterGrapheme";

/**
 * The text a font can draw for a label: letters in the case the font has, and
 * each character the font has no glyph for spelled as its code points in
 * brackets, `[d55c]`, or `[1f468-1f3fb]` for one of several. So two names in a
 * writing the font lacks stay two different labels, and none is blank.
 *
 * Spelling a spelled text again gives the same text.
 */
export function spellRasterLabel(
  text: string,
  font: IAutoMovieRasterLabelFont,
): string {
  let spelled: string = "";
  for (const { segment } of GRAPHEMES.segment(text))
    spelled += readRasterGrapheme(segment, font) ??
      `[${Array.from(segment.toLowerCase(), (point: string): string => point.codePointAt(0)!.toString(16)).join("-")}]`;
  return spelled;
}
