import type {
  IAutoMovieRasterImage,
  IAutoMovieRasterPoint,
} from "@automovie/interface";

import type { AutoMovieRenderPicture } from "../../picture/AutoMovieRenderPicture";
import type { IRasterLabelFont } from "./IRasterLabelFont";
import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { fillRasterRectangle } from "./fillRasterRectangle";
import { readRasterLabelBox } from "./readRasterLabelBox";
import { spellRasterLabel } from "./spellRasterLabel";

const DARK_RGB: readonly [number, number, number] = [16, 16, 16];
const WHITE_RGB: readonly [number, number, number] = [255, 255, 255];

/**
 * Burn a short caption, such as a film second or a mark's label, into a
 * picture, white on a dark box, so a thumbnail on a contact sheet still says
 * which moment it shows and a mark says what it is.
 *
 * The box is the rectangle {@link readRasterLabelBox} gives: its top-left
 * corner goes at `at`, the picture's top-left corner when omitted, moved left
 * and up as far as needed to keep the box inside the picture. The built-in
 * font covers ASCII with letters in one case; another character is spelled as
 * its code points by {@link spellRasterLabel}. `scale` enlarges each font pixel to a square of
 * that many pixels.
 */
export function stampRasterLabel(
  raster: IAutoMovieRasterImage,
  text: string,
  scale: number,
  at: IAutoMovieRasterPoint = { x: 0, y: 0 },
  font: IRasterLabelFont = RASTER_LABEL_FONT,
): void {
  const box: AutoMovieRenderPicture.ILabelBox = readRasterLabelBox(
    raster,
    text,
    scale,
    at,
    font,
  );
  fillRasterRectangle(
    raster,
    box.left,
    box.top,
    box.width,
    box.height,
    DARK_RGB,
  );
  const advance: number = (font.glyphWidth + font.spacing) * scale;
  const frame: readonly number[] = frameGlyph(font);
  for (const [index, character] of [
    ...spellRasterLabel(text, font),
  ].entries()) {
    const left: number = box.glyphs.left + index * advance;
    const rows: readonly number[] = font.glyphs[character] ?? frame;
    rows.forEach((bits: number, row: number): void => {
      for (let column: number = 0; column < font.glyphWidth; ++column)
        if ((bits & (1 << (font.glyphWidth - 1 - column))) !== 0)
          fillRasterRectangle(
            raster,
            left + column * scale,
            box.glyphs.top + row * scale,
            scale,
            scale,
            WHITE_RGB,
          );
    });
  }
}

/** The outline of a glyph's cell. */
function frameGlyph(font: IRasterLabelFont): readonly number[] {
  const full: number = (1 << font.glyphWidth) - 1;
  const sides: number = (1 << (font.glyphWidth - 1)) | 1;
  return Array.from({ length: font.glyphHeight }, (_: unknown, row: number) =>
    row === 0 || row === font.glyphHeight - 1 ? full : sides,
  );
}
