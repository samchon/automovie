import type { IRasterLabelFont } from "./IRasterLabelFont";

/**
 * The text a font can draw for a label: letters in one case, and each
 * character the font has no glyph for spelled as its code points in brackets,
 * `[d55c]`, or `[1f468-1f3fb]` for one of several. So two names in a writing
 * the font lacks stay two different labels, and none is blank.
 *
 * Spelling a spelled text again gives the same text.
 */
export function spellRasterLabel(text: string, font: IRasterLabelFont): string {
  let spelled: string = "";
  for (const { segment } of SEGMENTER.segment(text.toLowerCase())) {
    const points: string[] = [...segment];
    spelled += points.every((point: string): boolean =>
      Object.hasOwn(font.glyphs, point),
    )
      ? segment
      : `[${points.map((point: string): string => point.codePointAt(0)!.toString(16)).join("-")}]`;
  }
  return spelled;
}

const SEGMENTER: Intl.Segmenter = new Intl.Segmenter("und", {
  granularity: "grapheme",
});
