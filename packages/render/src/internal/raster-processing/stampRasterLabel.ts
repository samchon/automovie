import type {
  IAutoMovieRasterImage,
  IAutoMovieRasterPoint,
} from "@automovie/interface";

import { RASTER_LABEL_GLYPHS } from "./RASTER_LABEL_GLYPHS";
import { fillRasterRectangle } from "./fillRasterRectangle";
import { readRasterLabelBox } from "./readRasterLabelBox";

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
 * 3 × 5 pixel font covers digits, `.`, `:`, `-`, `/`, space and lower-case
 * `a`–`z`; other characters draw as blanks. `scale` enlarges each font pixel
 * to a square of that many pixels.
 */
export function stampRasterLabel(
  raster: IAutoMovieRasterImage,
  text: string,
  scale: number,
  at: IAutoMovieRasterPoint = { x: 0, y: 0 },
): void {
  const pad: number = scale * 2;
  const { left, top, width, height } = readRasterLabelBox(
    raster,
    text,
    scale,
    at,
  );
  fillRasterRectangle(raster, left, top, width, height, DARK_RGB);
  const lower: string = text.toLowerCase();
  let n: number = 0;
  for (const character of lower) {
    const rows: readonly number[] | undefined = RASTER_LABEL_GLYPHS[character];
    if (rows !== undefined) {
      const baseX: number = left + pad + n * 4 * scale;
      for (let row: number = 0; row < 5; ++row) {
        const bits: number = rows[row]!;
        if (bits === 0) continue;
        const py: number = top + pad + row * scale;
        if ((bits & 4) !== 0)
          fillRasterRectangle(raster, baseX, py, scale, scale, WHITE_RGB);
        if ((bits & 2) !== 0)
          fillRasterRectangle(
            raster,
            baseX + scale,
            py,
            scale,
            scale,
            WHITE_RGB,
          );
        if ((bits & 1) !== 0)
          fillRasterRectangle(
            raster,
            baseX + scale * 2,
            py,
            scale,
            scale,
            WHITE_RGB,
          );
      }
    }
    ++n;
  }
}
