import type { IAutoMovieRasterLabelFont } from "@automovie/interface";

/**
 * The characters of a font that draw one grapheme: the grapheme itself, composed
 * or in the other case, whichever the font has first. Null when it has none.
 */
export function readRasterGrapheme(
  grapheme: string,
  font: IAutoMovieRasterLabelFont,
): string | null {
  const lower: string = grapheme.toLowerCase();
  for (
    const form of
    [grapheme, grapheme.normalize("NFC"), lower, lower.normalize("NFC")]
  )
    if (
      [...form].every((point: string): boolean => Object.hasOwn(font.glyphs, point))
    )
      return form;
  return null;
}
